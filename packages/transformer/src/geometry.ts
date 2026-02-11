/**
 * Shared geometry utilities for CSN → Excalidraw transformation.
 *
 * Used by both the L1 semantic transformer and L2 representation rules.
 */

import type { CSNNode, CSNGroup } from "@canvas/csn";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface BoundingBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface GapCorridor {
  /** 'horizontal' = gap runs left-right (groups are stacked vertically).
   *  'vertical'   = gap runs top-bottom (groups are side-by-side). */
  axis: "horizontal" | "vertical";
  /** The fixed coordinate of the corridor midline (y for horizontal, x for vertical). */
  position: number;
  /** Range along the other axis [min, max] — the usable extent of this corridor. */
  range: [number, number];
  /** Width of the gap (distance between group edges). */
  width: number;
  /** Group IDs on either side. */
  groupA: string;
  groupB: string;
}

// ---------------------------------------------------------------------------
// Rectangle edge intersection
// ---------------------------------------------------------------------------

/**
 * Compute the point where a line from the center of a rectangle toward a
 * target point exits the rectangle boundary.
 *
 * Excalidraw only clips arrow endpoints to node boundaries during interactive
 * editing — when loading from JSON it renders raw points as-is. So we must
 * calculate edge intersection ourselves to avoid arrows passing through nodes.
 */
export function rectEdgePoint(
  cx: number, cy: number, halfW: number, halfH: number,
  tx: number, ty: number,
): [number, number] {
  const dx = tx - cx;
  const dy = ty - cy;
  if (dx === 0 && dy === 0) return [cx, cy];

  const tX = dx === 0 ? Infinity : halfW / Math.abs(dx);
  const tY = dy === 0 ? Infinity : halfH / Math.abs(dy);
  const t = Math.min(tX, tY);

  return [cx + t * dx, cy + t * dy];
}

// ---------------------------------------------------------------------------
// Node edge position (fixedPoint-based)
// ---------------------------------------------------------------------------

/**
 * Compute the absolute position of a point on a node's boundary.
 *
 * @param node  CSN node
 * @param fp    Normalized [x, y] in 0-1 range: [0.5,0]=top, [1,0.5]=right, [0.5,1]=bottom, [0,0.5]=left
 */
export function nodeEdgePos(
  node: CSNNode,
  fp: [number, number],
): [number, number] {
  return [node.pos[0] + node.size[0] * fp[0], node.pos[1] + node.size[1] * fp[1]];
}

// ---------------------------------------------------------------------------
// Group bounding boxes
// ---------------------------------------------------------------------------

const DEFAULT_PADDING = 30;

/**
 * Compute the bounding box for a group, using explicit pos/size if available,
 * otherwise computing from contained nodes with padding.
 */
export function computeGroupBounds(
  group: CSNGroup,
  nodes: Record<string, CSNNode>,
  padding: number = DEFAULT_PADDING,
): BoundingBox {
  if (group.pos && group.size) {
    return { x: group.pos[0], y: group.pos[1], w: group.size[0], h: group.size[1] };
  }
  return computeBoundsFromNodes(group.contains, nodes, padding);
}

/**
 * Compute a bounding box enclosing the given nodes with padding.
 */
export function computeBoundsFromNodes(
  nodeIds: string[],
  nodes: Record<string, CSNNode>,
  padding: number = DEFAULT_PADDING,
): BoundingBox {
  let minX = Infinity, minY = Infinity;
  let maxX = -Infinity, maxY = -Infinity;

  for (const id of nodeIds) {
    const node = nodes[id];
    if (node) {
      minX = Math.min(minX, node.pos[0]);
      minY = Math.min(minY, node.pos[1]);
      maxX = Math.max(maxX, node.pos[0] + node.size[0]);
      maxY = Math.max(maxY, node.pos[1] + node.size[1]);
    }
  }

  if (!isFinite(minX)) return { x: 0, y: 0, w: 100, h: 100 };

  return {
    x: minX - padding,
    y: minY - padding,
    w: maxX - minX + 2 * padding,
    h: maxY - minY + 2 * padding,
  };
}

// ---------------------------------------------------------------------------
// Gap corridor detection
// ---------------------------------------------------------------------------

const MIN_GAP = 10; // Minimum gap width to form a corridor

/**
 * Find gap corridors between all pairs of groups.
 *
 * A corridor is a strip of space between two group bounding boxes where
 * arrows can be routed without crossing through group backgrounds.
 */
export function findGapCorridors(
  groupBounds: ReadonlyMap<string, BoundingBox>,
): GapCorridor[] {
  const corridors: GapCorridor[] = [];
  const entries = [...groupBounds.entries()];

  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const [idA, a] = entries[i];
      const [idB, b] = entries[j];

      // Check for horizontal gap (groups stacked vertically)
      // Group A above Group B, or vice versa
      const aBottom = a.y + a.h;
      const bBottom = b.y + b.h;

      if (aBottom < b.y && b.y - aBottom >= MIN_GAP) {
        // A is above B — check x-overlap
        const xMin = Math.max(a.x, b.x);
        const xMax = Math.min(a.x + a.w, b.x + b.w);
        if (xMax > xMin) {
          corridors.push({
            axis: "horizontal",
            position: (aBottom + b.y) / 2,
            range: [xMin, xMax],
            width: b.y - aBottom,
            groupA: idA,
            groupB: idB,
          });
        }
      } else if (bBottom < a.y && a.y - bBottom >= MIN_GAP) {
        // B is above A
        const xMin = Math.max(a.x, b.x);
        const xMax = Math.min(a.x + a.w, b.x + b.w);
        if (xMax > xMin) {
          corridors.push({
            axis: "horizontal",
            position: (bBottom + a.y) / 2,
            range: [xMin, xMax],
            width: a.y - bBottom,
            groupA: idB,
            groupB: idA,
          });
        }
      }

      // Check for vertical gap (groups side-by-side)
      const aRight = a.x + a.w;
      const bRight = b.x + b.w;

      if (aRight < b.x && b.x - aRight >= MIN_GAP) {
        // A is left of B — check y-overlap
        const yMin = Math.max(a.y, b.y);
        const yMax = Math.min(a.y + a.h, b.y + b.h);
        if (yMax > yMin) {
          corridors.push({
            axis: "vertical",
            position: (aRight + b.x) / 2,
            range: [yMin, yMax],
            width: b.x - aRight,
            groupA: idA,
            groupB: idB,
          });
        }
      } else if (bRight < a.x && a.x - bRight >= MIN_GAP) {
        // B is left of A
        const yMin = Math.max(a.y, b.y);
        const yMax = Math.min(a.y + a.h, b.y + b.h);
        if (yMax > yMin) {
          corridors.push({
            axis: "vertical",
            position: (bRight + a.x) / 2,
            range: [yMin, yMax],
            width: a.x - bRight,
            groupA: idB,
            groupB: idA,
          });
        }
      }
    }
  }

  return corridors;
}

// ---------------------------------------------------------------------------
// Polyline helpers
// ---------------------------------------------------------------------------

/**
 * Find the midpoint of the longest segment in a polyline.
 * Used to position labels on elbowed arrows.
 */
export function longestSegmentMidpoint(
  points: [number, number][],
): { x: number; y: number; segmentIndex: number } {
  let longestLen = 0;
  let midX = 0, midY = 0;
  let bestIdx = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const len = Math.abs(x2 - x1) + Math.abs(y2 - y1); // Manhattan distance for orthogonal segments
    if (len > longestLen) {
      longestLen = len;
      midX = (x1 + x2) / 2;
      midY = (y1 + y2) / 2;
      bestIdx = i;
    }
  }

  return { x: midX, y: midY, segmentIndex: bestIdx };
}
