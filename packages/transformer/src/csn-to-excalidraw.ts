/**
 * CSN → Excalidraw Transformer (L1 Semantic Transform)
 *
 * Converts a CSN document into an Excalidraw snapshot, producing:
 * - Shape elements for each CSN node (rectangle, diamond, ellipse)
 * - Text elements for node labels (linked via containerId)
 * - Arrow elements for each CSN edge (with inline startBinding/endBinding)
 * - Text elements for edge labels (linked via containerId)
 * - Group background rectangles + label text for CSN groups
 *
 * After L1 transform, L2 representation rules are applied for better
 * visualization (elbowed routing, overlap avoidance, label placement).
 * Pass `{ rules: [] }` to get L1-only output.
 */

import type { CSNDocument, CSNNode, CSNEdge, CSNGroup } from "@canvas/csn";
import {
  CSN_SHAPE_TO_EXCALIDRAW,
  CSN_COLOR_TO_EXCALIDRAW,
  CSN_STROKE_COLOR_TO_EXCALIDRAW,
  CSN_EDGE_STYLE_TO_EXCALIDRAW,
} from "./mapping";
import type { SemanticColor } from "@canvas/csn";
import { generateNKeysBetween } from "fractional-indexing";
import { rectEdgePoint, computeBoundsFromNodes } from "./geometry";
import { applyRules, buildRuleContext, DEFAULT_RULES } from "./rules/index";
import type { RepresentationRule } from "./rules/types";

// ---------------------------------------------------------------------------
// Excalidraw snapshot types (lightweight — no @excalidraw dependency)
// ---------------------------------------------------------------------------

export interface ExcalidrawElement {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number | null;
  height: number | null;
  angle: number;
  strokeColor: string;
  backgroundColor: string;
  fillStyle: string;
  strokeWidth: number;
  strokeStyle: string;
  roughness: number;
  opacity: number;
  groupIds: string[];
  frameId: string | null;
  roundness: { type: number } | null;
  isDeleted: boolean;
  boundElements: { id: string; type: string }[] | null;
  locked: boolean;
  index: string;
  version: number;
  versionNonce: number;
  [key: string]: unknown;
}

export interface ExcalidrawSnapshot {
  type: "excalidraw";
  version: 2;
  source: string;
  elements: ExcalidrawElement[];
  appState: {
    viewBackgroundColor: string;
    [key: string]: unknown;
  };
  files: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const GROUP_PADDING = 30;
const DEFAULT_FONT_SIZE = 20;
const LABEL_FONT_SIZE = 16;

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Options for the CSN → Excalidraw transformation.
 */
export interface CsnToExcalidrawOptions {
  /**
   * L2 representation rules to apply after the semantic transform.
   * Defaults to DEFAULT_RULES (elbowed routing, endpoint separation, label positioning).
   * Pass [] to get L1-only output with no post-processing.
   */
  rules?: RepresentationRule[];
}

/**
 * Convert a CSN document to an Excalidraw snapshot.
 *
 * Applies L1 semantic transform followed by L2 representation rules.
 */
export function csnToExcalidraw(
  doc: CSNDocument,
  options?: CsnToExcalidrawOptions,
): ExcalidrawSnapshot {
  const elements: ExcalidrawElement[] = [];

  console.log('[csnToExcalidraw] Transforming CSN with nodes:', Object.keys(doc.nodes).length);

  // Build node-to-group lookup
  const nodeToGroup = new Map<string, string>();
  if (doc.groups) {
    for (const [groupId, group] of Object.entries(doc.groups)) {
      for (const nodeId of group.contains) {
        nodeToGroup.set(nodeId, groupId);
      }
    }
  }

  // Build node-to-arrows lookup (which arrows bind to each node)
  const nodeArrows = new Map<string, { id: string; type: string }[]>();
  for (const [edgeId, edge] of Object.entries(doc.edges)) {
    if (edge.from) {
      if (!nodeArrows.has(edge.from)) nodeArrows.set(edge.from, []);
      nodeArrows.get(edge.from)!.push({ id: edgeId, type: "arrow" });
    }
    if (edge.to) {
      if (!nodeArrows.has(edge.to)) nodeArrows.set(edge.to, []);
      nodeArrows.get(edge.to)!.push({ id: edgeId, type: "arrow" });
    }
  }

  // Count total elements to generate indices
  let elementCount = 0;
  if (doc.groups) {
    for (const group of Object.values(doc.groups)) {
      elementCount += group.label ? 2 : 1; // bg + optional label
    }
  }
  for (const node of Object.values(doc.nodes)) {
    elementCount += node.label ? 2 : 1; // shape + label (container before bound text)
  }
  for (const edge of Object.values(doc.edges)) {
    elementCount += edge.label ? 2 : 1; // arrow + label (container before bound text)
  }

  // Generate all fractional indices upfront
  const indices = generateNKeysBetween(null, null, elementCount);
  let indexCounter = 0;

  // Helper to get next index (should never fail due to pre-calculation)
  const nextIndex = (): string => {
    const idx = indices[indexCounter++];
    if (!idx) throw new Error("Ran out of fractional indices");
    return idx;
  };

  // 1. Groups → background rectangles + label text
  if (doc.groups) {
    for (const [groupId, group] of Object.entries(doc.groups)) {
      const groupEls = buildGroupBackground(
        groupId,
        group,
        doc.nodes,
        nextIndex(),
        group.label ? nextIndex() : undefined,
      );
      for (const el of groupEls) {
        elements.push(el);
      }
    }
  }

  // 2. Nodes → shape elements + text label elements
  // IMPORTANT: Container shapes must come BEFORE their bound text labels
  // (Excalidraw requires bound text to have a higher fractional index than its container)
  for (const [nodeId, node] of Object.entries(doc.nodes)) {
    const groupId = nodeToGroup.get(nodeId);
    const groupIds = groupId ? [groupId] : [];

    const hasLabel = !!node.label;

    // Shape element first (lower index)
    // boundElements includes both the text label AND any arrows connected to this node
    const boundElements: { id: string; type: string }[] = [];
    if (hasLabel) {
      boundElements.push({ id: `${nodeId}_label`, type: "text" });
    }
    const arrows = nodeArrows.get(nodeId);
    if (arrows) {
      boundElements.push(...arrows);
    }
    const shapeEl = buildShapeElement(nodeId, node, groupIds, nextIndex(), boundElements.length > 0 ? boundElements : null);
    elements.push(shapeEl);

    // Text label after its container (higher index)
    if (hasLabel) {
      const textEl = buildTextElement(
        `${nodeId}_label`,
        node.label!,
        node.pos[0],
        node.pos[1],
        node.size[0],
        node.size[1],
        nodeId,
        groupIds,
        nextIndex(),
      );
      elements.push(textEl);
    }
  }

  // 3. Edges → arrow elements + optional label text elements
  // IMPORTANT: Arrow containers must come BEFORE their bound text labels
  for (const [edgeId, edge] of Object.entries(doc.edges)) {
    const sourceNode = doc.nodes[edge.from];
    const targetNode = doc.nodes[edge.to];

    const hasLabel = !!edge.label;

    // Arrow element first (lower index)
    const boundElements = hasLabel ? [{ id: `${edgeId}_label`, type: "text" }] : null;
    const arrowEl = buildArrowElement(edgeId, edge, sourceNode, targetNode, nextIndex(), boundElements);
    elements.push(arrowEl);

    // Arrow label after its container (higher index)
    // Use the arrow element's actual edge-to-edge coordinates for label placement
    if (hasLabel) {
      const midX = arrowEl.x + (arrowEl.points as number[][])[1][0] / 2;
      const midY = arrowEl.y + (arrowEl.points as number[][])[1][1] / 2;

      const textEl = buildTextElement(
        `${edgeId}_label`,
        edge.label!,
        midX - edge.label!.length * 5,
        midY - 12,
        edge.label!.length * 10,
        24,
        edgeId,
        [],
        nextIndex(),
      );
      elements.push(textEl);
    }
  }

  console.log('[csnToExcalidraw] Output elements:', elements.length);
  if (elements.length > 0) {
    console.log('[csnToExcalidraw] Sample element stroke:', elements[0].strokeColor);
    // Log first few elements to debug text rendering
    console.log('[csnToExcalidraw] First 5 elements:', elements.slice(0, 5).map(el => ({
      id: el.id,
      type: el.type,
      text: (el as any).text,
      containerId: (el as any).containerId,
      boundElements: el.boundElements
    })));
  }

  const snapshot: ExcalidrawSnapshot = {
    type: "excalidraw",
    version: 2,
    source: "canvas-transformer",
    elements,
    appState: {
      viewBackgroundColor: "#ffffff",
    },
    files: {},
  };

  // --- L2: Apply representation rules ---
  const rules = options?.rules ?? DEFAULT_RULES;
  if (rules.length === 0) return snapshot;

  const ctx = buildRuleContext(doc);
  return applyRules(snapshot, ctx, rules);
}

// ---------------------------------------------------------------------------
// Element builders
// ---------------------------------------------------------------------------

function buildShapeElement(
  nodeId: string,
  node: CSNNode,
  groupIds: string[],
  index: string,
  boundElements: { id: string; type: string }[] | null = null,
): ExcalidrawElement {
  const mapping = CSN_SHAPE_TO_EXCALIDRAW[node.shape];

  // Map semantic color to hex
  let backgroundColor = "transparent";
  let strokeColor = "#1e1e1e"; // Default dark stroke for light mode
  if (node.semantic?.color !== undefined) {
    const bgColor = CSN_COLOR_TO_EXCALIDRAW[node.semantic.color as SemanticColor];
    const stColor = CSN_STROKE_COLOR_TO_EXCALIDRAW[node.semantic.color as SemanticColor];
    if (bgColor) backgroundColor = bgColor;
    if (stColor) strokeColor = stColor;
  }

  return {
    id: nodeId,
    type: mapping.type,
    x: node.pos[0],
    y: node.pos[1],
    width: node.size[0],
    height: node.size[1],
    angle: 0,
    strokeColor,
    backgroundColor,
    fillStyle: "solid",
    strokeWidth: 2,
    strokeStyle: "solid",
    roughness: 1,
    opacity: 100,
    groupIds,
    frameId: null,
    roundness: mapping.roundness,
    isDeleted: false,
    boundElements,
    locked: false,
    index,
    version: 1,
    versionNonce: Math.floor(Math.random() * 1000000000),
  };
}

function buildTextElement(
  textId: string,
  text: string,
  parentX: number,
  parentY: number,
  parentWidth: number,
  parentHeight: number,
  containerId: string | null,
  groupIds: string[],
  index: string,
): ExcalidrawElement {
  // IMPORTANT: restoreElements() with refreshDimensions calculates width/height,
  // but does NOT calculate x/y positions for bound text. We must provide initial positions.
  // Excalidraw will fine-tune these during rendering, but needs a reasonable starting point.

  // Estimate text dimensions for initial positioning
  const estimatedHeight = DEFAULT_FONT_SIZE * 1.25; // lineHeight
  const estimatedWidth = text.length * DEFAULT_FONT_SIZE * 0.6;

  return {
    id: textId,
    type: "text",
    // Center text in parent container (restoreElements will adjust dimensions)
    x: parentX + (parentWidth - estimatedWidth) / 2,
    y: parentY + (parentHeight - estimatedHeight) / 2,
    width: null,  // Let restoreElements() calculate this
    height: null, // Let restoreElements() calculate this
    angle: 0,
    strokeColor: "#000000",
    backgroundColor: "transparent",
    fillStyle: "solid",
    strokeWidth: 1,
    strokeStyle: "solid",
    roughness: 0,
    opacity: 100,
    groupIds,
    frameId: null,
    roundness: null,
    isDeleted: false,
    boundElements: null,
    locked: false,
    index,
    version: 1,
    versionNonce: Math.floor(Math.random() * 1000000000),
    text,
    fontSize: DEFAULT_FONT_SIZE,
    fontFamily: 1,
    textAlign: "center",
    verticalAlign: "middle",
    containerId,
    originalText: text,
    autoResize: true,
  } as ExcalidrawElement;
}


function buildArrowElement(
  edgeId: string,
  edge: CSNEdge,
  sourceNode: CSNNode | undefined,
  targetNode: CSNNode | undefined,
  index: string,
  boundElements: { id: string; type: string }[] | null = null,
): ExcalidrawElement {
  const srcCX = sourceNode ? sourceNode.pos[0] + sourceNode.size[0] / 2 : 0;
  const srcCY = sourceNode ? sourceNode.pos[1] + sourceNode.size[1] / 2 : 0;
  const tgtCX = targetNode ? targetNode.pos[0] + targetNode.size[0] / 2 : 0;
  const tgtCY = targetNode ? targetNode.pos[1] + targetNode.size[1] / 2 : 0;

  // Calculate edge-to-edge points (exit point on source, entry point on target)
  let startX = srcCX, startY = srcCY;
  let endX = tgtCX, endY = tgtCY;

  if (sourceNode) {
    [startX, startY] = rectEdgePoint(
      srcCX, srcCY, sourceNode.size[0] / 2, sourceNode.size[1] / 2,
      tgtCX, tgtCY,
    );
  }
  if (targetNode) {
    [endX, endY] = rectEdgePoint(
      tgtCX, tgtCY, targetNode.size[0] / 2, targetNode.size[1] / 2,
      srcCX, srcCY,
    );
  }

  const strokeStyle =
    CSN_EDGE_STYLE_TO_EXCALIDRAW[edge.style ?? "solid"] ?? "solid";

  return {
    id: edgeId,
    type: "arrow",
    x: startX,
    y: startY,
    width: Math.abs(endX - startX),
    height: Math.abs(endY - startY),
    angle: 0,
    strokeColor: "#1e1e1e",
    backgroundColor: "transparent",
    fillStyle: "solid",
    strokeWidth: 2,
    strokeStyle,
    roughness: 1,
    opacity: 100,
    groupIds: [],
    frameId: null,
    roundness: { type: 2 },
    isDeleted: false,
    boundElements,
    locked: false,
    index,
    version: 1,
    versionNonce: Math.floor(Math.random() * 1000000000),
    points: [[0, 0], [endX - startX, endY - startY]],
    startBinding: sourceNode
      ? { elementId: edge.from, focus: 0, gap: 1, fixedPoint: null }
      : null,
    endBinding: targetNode
      ? { elementId: edge.to, focus: 0, gap: 1, fixedPoint: null }
      : null,
    startArrowhead: null,
    endArrowhead: "arrow",
    elbowed: false,
  } as ExcalidrawElement;
}

function buildGroupBackground(
  groupId: string,
  group: CSNGroup,
  nodes: Record<string, CSNNode>,
  bgIndex: string,
  labelIndex?: string,
): ExcalidrawElement[] {
  const [x, y] = getFramePosition(group, nodes);
  const [w, h] = getFrameSize(group, nodes, x, y);

  // Resolve group color from semantic (fallback to light gray for light mode)
  const groupColor = group.semantic?.color as SemanticColor | undefined;
  const bgColor = groupColor ? CSN_COLOR_TO_EXCALIDRAW[groupColor] : "#f1f3f5"; // Light gray background
  const strokeColor = groupColor ? CSN_STROKE_COLOR_TO_EXCALIDRAW[groupColor] : "#495057"; // Dark gray stroke

  const bgRect: ExcalidrawElement = {
    id: `group_bg_${groupId}`,
    type: "rectangle",
    x,
    y,
    width: w,
    height: h,
    angle: 0,
    strokeColor,
    backgroundColor: bgColor,
    fillStyle: "solid",
    strokeWidth: 2,
    strokeStyle: "solid",
    roughness: 0,
    opacity: 20,
    groupIds: [groupId],
    frameId: null,
    roundness: { type: 3 },
    isDeleted: false,
    boundElements: null,
    locked: false,
    index: bgIndex,
    version: 1,
    versionNonce: Math.floor(Math.random() * 1000000000),
  };

  const elements: ExcalidrawElement[] = [bgRect];

  if (group.label && labelIndex) {
    const GROUP_LABEL_FONT_SIZE = 18;
    const labelEl: ExcalidrawElement = {
      id: `group_label_${groupId}`,
      type: "text",
      x: x + 12,
      y: y + 8,
      width: group.label.length * GROUP_LABEL_FONT_SIZE * 0.6,
      height: GROUP_LABEL_FONT_SIZE * 1.25,
      angle: 0,
      strokeColor,
      backgroundColor: "transparent",
      fillStyle: "solid",
      strokeWidth: 1,
      strokeStyle: "solid",
      roughness: 0,
      opacity: 100,
      groupIds: [groupId],
      frameId: null,
      roundness: null,
      isDeleted: false,
      boundElements: null,
      locked: false,
      index: labelIndex,
      version: 1,
      versionNonce: Math.floor(Math.random() * 1000000000),
      text: group.label,
      fontSize: GROUP_LABEL_FONT_SIZE,
      fontFamily: 2,
      textAlign: "left",
      verticalAlign: "top",
      containerId: null,
      originalText: group.label,
      autoResize: true,
    } as ExcalidrawElement;
    elements.push(labelEl);
  }

  return elements;
}

// ---------------------------------------------------------------------------
// Geometry helpers (delegates to shared geometry module)
// ---------------------------------------------------------------------------

function getFramePosition(
  group: CSNGroup,
  nodes: Record<string, CSNNode>,
): [number, number] {
  if (group.pos !== undefined) {
    return group.pos;
  }
  const bounds = computeBoundsFromNodes(group.contains, nodes, GROUP_PADDING);
  return [bounds.x, bounds.y];
}

function getFrameSize(
  group: CSNGroup,
  nodes: Record<string, CSNNode>,
  frameX: number,
  frameY: number,
): [number, number] {
  if (group.size !== undefined) {
    return group.size;
  }
  const bounds = computeBoundsFromNodes(group.contains, nodes, GROUP_PADDING);
  return [bounds.w, bounds.h];
}
