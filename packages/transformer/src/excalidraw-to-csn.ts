/**
 * Excalidraw → CSN Transformer
 *
 * Extracts a CSN document from an Excalidraw snapshot.
 * Reverses the transformation performed by csn-to-excalidraw.ts.
 */

import type {
  CSNDocument,
  CSNNode,
  CSNEdge,
  CSNGroup,
  NodeShape,
  SemanticColor,
  EdgeStyle,
} from "@canvas/csn";
import {
  EXCALIDRAW_TYPE_TO_CSN,
  EXCALIDRAW_COLOR_TO_CSN,
  EXCALIDRAW_STROKE_TO_CSN,
} from "./mapping";
import type { ExcalidrawSnapshot, ExcalidrawElement } from "./csn-to-excalidraw";

const SHAPE_TYPES = new Set(["rectangle", "diamond", "ellipse"]);

/**
 * Convert an Excalidraw snapshot back into a CSN document.
 */
export function excalidrawToCSN(snapshot: ExcalidrawSnapshot): CSNDocument {
  const { elements } = snapshot;
  const nodes: Record<string, CSNNode> = {};
  const edges: Record<string, CSNEdge> = {};
  const groups: Record<string, CSNGroup> = {};

  // 1. Build text lookup: containerId → text content
  const textByContainer = new Map<string, string>();
  for (const el of elements) {
    if (el.type === "text" && el["containerId"]) {
      textByContainer.set(el["containerId"] as string, el["text"] as string);
    }
  }

  // 2. Extract shapes (nodes)
  for (const el of elements) {
    if (!SHAPE_TYPES.has(el.type)) continue;
    if (el.isDeleted) continue;

    // Skip group background rectangles
    if (el.id.startsWith("group_bg_")) continue;

    const nodeId = el.id;
    let shape: NodeShape = EXCALIDRAW_TYPE_TO_CSN[el.type] ?? "rectangle";

    // Distinguish "rounded" from "rectangle" by checking roundness
    if (el.type === "rectangle" && el.roundness?.type === 3) {
      shape = "rounded";
    }

    // Get label from associated text element
    const label = textByContainer.get(nodeId) ?? nodeId;

    // Map color (backgroundColor or strokeColor → semantic color)
    const color: SemanticColor =
      EXCALIDRAW_COLOR_TO_CSN[el.backgroundColor] ??
      EXCALIDRAW_COLOR_TO_CSN[el.strokeColor] ??
      "gray";

    nodes[nodeId] = {
      label,
      shape,
      pos: [el.x, el.y],
      size: [el.width ?? 0, el.height ?? 0],
      semantic: { color },
    };

    // Track group membership via groupIds
    if (el.groupIds.length > 0) {
      for (const gid of el.groupIds) {
        if (!groups[gid]) {
          groups[gid] = { contains: [] };
        }
        groups[gid].contains.push(nodeId);
      }
    }
  }

  // 3. Extract group labels from group_label_* text elements
  for (const el of elements) {
    if (el.type === "text" && el.id.startsWith("group_label_")) {
      const groupId = el.id.replace(/^group_label_/, "");
      if (groups[groupId]) {
        groups[groupId].label = el["text"] as string;
      }
    }
  }

  // 4. Extract arrows (edges)
  for (const el of elements) {
    if (el.type !== "arrow" || el.isDeleted) continue;

    const startBinding = el["startBinding"] as
      | { elementId: string }
      | null
      | undefined;
    const endBinding = el["endBinding"] as
      | { elementId: string }
      | null
      | undefined;

    if (startBinding?.elementId && endBinding?.elementId) {
      const fromId = startBinding.elementId;
      const toId = endBinding.elementId;
      const style: EdgeStyle =
        EXCALIDRAW_STROKE_TO_CSN[el.strokeStyle] ?? "solid";

      const edge: CSNEdge = { from: fromId, to: toId, style };

      // Get label from associated text element
      const arrowLabel = textByContainer.get(el.id);
      if (arrowLabel) {
        edge.label = arrowLabel;
      }

      edges[el.id] = edge;
    }
  }

  return {
    version: "1.0",
    canvas: {
      direction: "LR",
    },
    nodes,
    edges,
    ...(Object.keys(groups).length > 0 ? { groups } : {}),
  };
}
