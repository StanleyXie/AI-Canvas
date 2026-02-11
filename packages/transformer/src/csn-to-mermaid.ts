/**
 * CSN → Mermaid Transformer
 *
 * Generates Mermaid flowchart syntax from a CSN document.
 * Supports nodes, edges (with labels/styles), and groups (as subgraphs).
 */

import type { CSNDocument, CSNNode, CSNEdge, NodeShape, EdgeStyle } from "@canvas/csn";
import { CSN_SHAPE_TO_MERMAID, CSN_EDGE_STYLE_TO_MERMAID } from "./mapping";

/**
 * Convert a CSN document to Mermaid flowchart syntax.
 */
export function csnToMermaid(doc: CSNDocument): string {
  const lines: string[] = [];
  const direction = doc.canvas.direction;

  lines.push(`graph ${direction}`);

  // Track which nodes are inside groups so we render them inside subgraphs
  const nodeToGroup = new Map<string, string>();
  if (doc.groups) {
    for (const [groupId, group] of Object.entries(doc.groups)) {
      for (const nodeId of group.contains) {
        nodeToGroup.set(nodeId, groupId);
      }
    }
  }

  // Render groups as subgraphs
  const renderedNodes = new Set<string>();

  if (doc.groups) {
    for (const [groupId, group] of Object.entries(doc.groups)) {
      const label = group.label ?? groupId;
      lines.push(`  subgraph ${groupId}["${escapeLabel(label)}"]`);
      for (const nodeId of group.contains) {
        const node = doc.nodes[nodeId];
        if (node) {
          lines.push(`    ${formatNode(nodeId, node)}`);
          renderedNodes.add(nodeId);
        }
      }
      lines.push("  end");
    }
  }

  // Render ungrouped nodes
  for (const [nodeId, node] of Object.entries(doc.nodes)) {
    if (!renderedNodes.has(nodeId)) {
      lines.push(`  ${formatNode(nodeId, node)}`);
    }
  }

  // Render edges
  for (const [_edgeId, edge] of Object.entries(doc.edges)) {
    lines.push(`  ${formatEdge(edge)}`);
  }

  return lines.join("\n");
}

function formatNode(id: string, node: CSNNode): string {
  const [open, close] = CSN_SHAPE_TO_MERMAID[node.shape] ?? ["[", "]"];
  return `${sanitizeId(id)}${open}"${escapeLabel(node.label)}"${close}`;
}

function formatEdge(edge: CSNEdge): string {
  const arrow = CSN_EDGE_STYLE_TO_MERMAID[edge.style ?? "solid"] ?? "-->";
  const from = sanitizeId(edge.from);
  const to = sanitizeId(edge.to);

  if (edge.label) {
    // Mermaid label syntax: A -->|label| B
    return `${from} ${arrow}|${escapeLabel(edge.label)}| ${to}`;
  }
  return `${from} ${arrow} ${to}`;
}

/**
 * Sanitize node ID for Mermaid (no spaces, special chars).
 * Mermaid IDs must be alphanumeric + underscores + hyphens.
 */
function sanitizeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, "_");
}

/**
 * Escape label text for Mermaid (handle quotes and special chars).
 */
function escapeLabel(text: string): string {
  return text.replace(/"/g, "&quot;");
}
