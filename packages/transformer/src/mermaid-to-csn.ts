/**
 * Mermaid -> CSN Transformer
 *
 * Parses Mermaid flowchart/graph syntax and produces a CSN document.
 * Uses a custom regex-based parser since @mermaid-js/parser v0.6.x
 * does not include a flowchart grammar.
 */

import type {
  CSNDocument,
  CSNNode,
  CSNEdge,
  CSNGroup,
  Direction,
  NodeShape,
  EdgeStyle,
} from "@canvas/csn";
import { MERMAID_SHAPE_TO_CSN, MERMAID_EDGE_TO_CSN } from "./mapping";
import { layoutCSN } from "./layout";

// ---------------------------------------------------------------------------
// Internal parse types
// ---------------------------------------------------------------------------

interface ParsedNode {
  id: string;
  label: string;
  shapeKey: string; // key into MERMAID_SHAPE_TO_CSN
}

interface ParsedEdge {
  from: string;
  to: string;
  label?: string;
  styleKey: string; // key into MERMAID_EDGE_TO_CSN
}

interface ParsedSubgraph {
  id: string;
  label: string;
  contains: string[];
}

interface ParseResult {
  direction: Direction;
  nodes: Map<string, ParsedNode>;
  edges: ParsedEdge[];
  subgraphs: ParsedSubgraph[];
}

// ---------------------------------------------------------------------------
// Shape detection from bracket syntax
// ---------------------------------------------------------------------------

/**
 * Try to parse a node definition like `A[text]`, `A(text)`, `A{text}`,
 * `A((text))`, `A[(text)]`.
 *
 * Returns [id, label, shapeKey] or null if no node definition found.
 */
function parseNodeDef(token: string): [string, string, string] | null {
  // Order matters: check double-bracket forms before single-bracket

  // A((text)) — circle / ellipse
  let m = token.match(/^([a-zA-Z0-9_-]+)\(\((.+?)\)\)$/);
  if (m) return [m[1]!, m[2]!, "circle"];

  // A[(text)] — cylinder
  m = token.match(/^([a-zA-Z0-9_-]+)\[\((.+?)\)\]$/);
  if (m) return [m[1]!, m[2]!, "cylinder"];

  // A[[text]] — subroutine
  m = token.match(/^([a-zA-Z0-9_-]+)\[\[(.+?)\]\]$/);
  if (m) return [m[1]!, m[2]!, "subroutine"];

  // A{{text}} — hexagon
  m = token.match(/^([a-zA-Z0-9_-]+)\{\{(.+?)\}\}$/);
  if (m) return [m[1]!, m[2]!, "hexagon"];

  // A{text} — diamond
  m = token.match(/^([a-zA-Z0-9_-]+)\{(.+?)\}$/);
  if (m) return [m[1]!, m[2]!, "diamond"];

  // A(text) — rounded
  m = token.match(/^([a-zA-Z0-9_-]+)\((.+?)\)$/);
  if (m) return [m[1]!, m[2]!, "rounded"];

  // A[text] — rect
  m = token.match(/^([a-zA-Z0-9_-]+)\[(.+?)\]$/);
  if (m) return [m[1]!, m[2]!, "rect"];

  return null;
}

/**
 * Strip surrounding quotes from a label if present.
 */
function stripQuotes(s: string): string {
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

/**
 * Ensure a node is registered in the node map. If only an ID is referenced
 * (no shape definition), create a default rectangle node.
 */
function ensureNode(nodes: Map<string, ParsedNode>, id: string): void {
  if (!nodes.has(id)) {
    nodes.set(id, { id, label: id, shapeKey: "rect" });
  }
}

// ---------------------------------------------------------------------------
// Edge parsing
// ---------------------------------------------------------------------------

// Edge patterns ordered by specificity (longer arrows first)
const EDGE_PATTERNS: Array<{ regex: RegExp; styleKey: string }> = [
  // Dotted arrow with label in pipes: -.->|label|
  { regex: /-\.->/, styleKey: "dotted_point" },
  // Dotted open: -.-
  { regex: /-\.-/, styleKey: "dotted_open" },
  // Thick arrow: ==>
  { regex: /==>/, styleKey: "thick_point" },
  // Thick open: ===
  { regex: /===/, styleKey: "thick_open" },
  // Double arrow: <-->
  { regex: /<-->/, styleKey: "double_arrow_point" },
  // Arrow point: -->
  { regex: /-->/, styleKey: "arrow_point" },
  // Arrow open: ---
  { regex: /---/, styleKey: "arrow_open" },
  // Arrow cross: --x
  { regex: /--x/, styleKey: "arrow_cross" },
  // Arrow circle: --o
  { regex: /--o/, styleKey: "arrow_circle" },
];

/**
 * Try to split a line into left-side, edge, right-side with optional labels.
 * Returns parsed edge info or null.
 */
function tryParseEdge(
  line: string,
): { leftPart: string; rightPart: string; label?: string; styleKey: string } | null {
  for (const { regex, styleKey } of EDGE_PATTERNS) {
    // Try: LEFT ARROW|label| RIGHT
    const pipeLabel = new RegExp(
      `^(.+?)\\s*${regex.source}\\|([^|]*)\\|\\s*(.+)$`,
    );
    let m = line.match(pipeLabel);
    if (m) {
      return {
        leftPart: m[1]!.trim(),
        rightPart: m[3]!.trim(),
        label: m[2]!.trim(),
        styleKey,
      };
    }

    // Try: LEFT -- text --> RIGHT (only for --> style)
    if (styleKey === "arrow_point") {
      const textLabel = /^(.+?)\s*--\s+(.+?)\s+-->\s*(.+)$/;
      m = line.match(textLabel);
      if (m) {
        return {
          leftPart: m[1]!.trim(),
          rightPart: m[3]!.trim(),
          label: m[2]!.trim(),
          styleKey,
        };
      }
    }

    // Try: LEFT ARROW RIGHT (no label)
    const noLabel = new RegExp(`^(.+?)\\s*${regex.source}\\s*(.+)$`);
    m = line.match(noLabel);
    if (m) {
      return {
        leftPart: m[1]!.trim(),
        rightPart: m[2]!.trim(),
        label: undefined,
        styleKey,
      };
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// Main parser
// ---------------------------------------------------------------------------

/**
 * Parse Mermaid flowchart/graph syntax into an intermediate representation.
 */
function parseMermaid(code: string): ParseResult {
  const lines = code.split("\n").map((l) => l.trim());
  const nodes = new Map<string, ParsedNode>();
  const edges: ParsedEdge[] = [];
  const subgraphs: ParsedSubgraph[] = [];
  let direction: Direction = "LR";

  // Stack to track nested subgraphs
  const subgraphStack: ParsedSubgraph[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;

    // Skip empty lines and comments
    if (!line || line.startsWith("%%")) continue;

    // Header line: graph/flowchart DIRECTION
    const headerMatch = line.match(
      /^(?:graph|flowchart)\s+(TD|TB|LR|BT|RL)\s*$/i,
    );
    if (headerMatch) {
      const dir = headerMatch[1]!.toUpperCase();
      direction = (dir === "TB" ? "TD" : dir) as Direction;
      continue;
    }

    // Subgraph start: subgraph id or subgraph id[label]
    const subgraphMatch = line.match(
      /^subgraph\s+([a-zA-Z0-9_-]+)(?:\s*\[["']?(.+?)["']?\])?\s*$/,
    );
    if (subgraphMatch) {
      const sg: ParsedSubgraph = {
        id: subgraphMatch[1]!,
        label: subgraphMatch[2]
          ? stripQuotes(subgraphMatch[2])
          : subgraphMatch[1]!,
        contains: [],
      };
      subgraphStack.push(sg);
      subgraphs.push(sg);
      continue;
    }

    // Subgraph end
    if (line === "end") {
      subgraphStack.pop();
      continue;
    }

    // Try to parse as edge line
    const edgeParsed = tryParseEdge(line);
    if (edgeParsed) {
      // Left and right might be node definitions or bare IDs
      const leftNode = parseNodeDef(edgeParsed.leftPart);
      const rightNode = parseNodeDef(edgeParsed.rightPart);

      let fromId: string;
      let toId: string;

      if (leftNode) {
        const [id, label, shapeKey] = leftNode;
        fromId = id;
        nodes.set(id, { id, label: stripQuotes(label), shapeKey });
      } else {
        fromId = edgeParsed.leftPart.replace(/[^a-zA-Z0-9_-]/g, "");
        ensureNode(nodes, fromId);
      }

      if (rightNode) {
        const [id, label, shapeKey] = rightNode;
        toId = id;
        nodes.set(id, { id, label: stripQuotes(label), shapeKey });
      } else {
        toId = edgeParsed.rightPart.replace(/[^a-zA-Z0-9_-]/g, "");
        ensureNode(nodes, toId);
      }

      edges.push({
        from: fromId,
        to: toId,
        label: edgeParsed.label,
        styleKey: edgeParsed.styleKey,
      });

      // Track nodes in current subgraph
      if (subgraphStack.length > 0) {
        const currentSg = subgraphStack[subgraphStack.length - 1]!;
        if (!currentSg.contains.includes(fromId)) {
          currentSg.contains.push(fromId);
        }
        if (!currentSg.contains.includes(toId)) {
          currentSg.contains.push(toId);
        }
      }

      continue;
    }

    // Try to parse as standalone node definition (no edge)
    const nodeDef = parseNodeDef(line);
    if (nodeDef) {
      const [id, label, shapeKey] = nodeDef;
      nodes.set(id, { id, label: stripQuotes(label), shapeKey });

      if (subgraphStack.length > 0) {
        const currentSg = subgraphStack[subgraphStack.length - 1]!;
        if (!currentSg.contains.includes(id)) {
          currentSg.contains.push(id);
        }
      }
      continue;
    }

    // Bare node ID reference on its own line
    const bareId = line.match(/^([a-zA-Z0-9_-]+)\s*$/);
    if (bareId) {
      const id = bareId[1]!;
      // Don't register "graph", "flowchart", "end", "subgraph" as nodes
      if (!["graph", "flowchart", "end", "subgraph"].includes(id.toLowerCase())) {
        ensureNode(nodes, id);
        if (subgraphStack.length > 0) {
          const currentSg = subgraphStack[subgraphStack.length - 1]!;
          if (!currentSg.contains.includes(id)) {
            currentSg.contains.push(id);
          }
        }
      }
    }
  }

  return { direction, nodes, edges, subgraphs };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Convert Mermaid flowchart/graph syntax to a CSN document.
 *
 * Supports:
 * - `graph TD/LR/BT/RL` and `flowchart TD/LR/BT/RL` headers
 * - Node shapes: `A[text]`, `A(text)`, `A{text}`, `A((text))`, `A[(text)]`
 * - Edges: `-->`, `-.->`, `==>`
 * - Edge labels: `-->|label|` and `-- text -->`
 * - Subgraphs: `subgraph id[label] ... end`
 */
export async function mermaidToCSN(mermaidCode: string): Promise<CSNDocument> {
  const parsed = parseMermaid(mermaidCode);

  // Build CSN nodes
  const csnNodes: Record<string, CSNNode> = {};
  for (const [id, pNode] of parsed.nodes) {
    const shape: NodeShape =
      MERMAID_SHAPE_TO_CSN[pNode.shapeKey] ?? "rectangle";
    csnNodes[id] = {
      label: pNode.label,
      shape,
      pos: [0, 0], // placeholder — will be computed by layout
      size: [120, 60],
    };
  }

  // Build CSN edges
  const csnEdges: Record<string, CSNEdge> = {};
  for (let i = 0; i < parsed.edges.length; i++) {
    const pEdge = parsed.edges[i]!;
    const style: EdgeStyle = MERMAID_EDGE_TO_CSN[pEdge.styleKey] ?? "solid";
    const edge: CSNEdge = {
      from: pEdge.from,
      to: pEdge.to,
      style,
    };
    if (pEdge.label) {
      edge.label = pEdge.label;
    }
    csnEdges[`e${i + 1}`] = edge;
  }

  // Build CSN groups from subgraphs
  let csnGroups: Record<string, CSNGroup> | undefined;
  if (parsed.subgraphs.length > 0) {
    csnGroups = {};
    for (const sg of parsed.subgraphs) {
      csnGroups[sg.id] = {
        label: sg.label,
        contains: sg.contains,
      };
    }
  }

  // Assemble the document with placeholder positions
  const doc: CSNDocument = {
    version: "1.0",
    canvas: { direction: parsed.direction },
    nodes: csnNodes,
    edges: csnEdges,
    ...(csnGroups ? { groups: csnGroups } : {}),
  };

  // Compute layout
  return await layoutCSN(doc);
}
