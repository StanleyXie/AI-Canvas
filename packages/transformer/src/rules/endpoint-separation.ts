/**
 * L2 Rule: Endpoint separation.
 *
 * When multiple elbowed arrows target the same node from the same direction,
 * spread their fixedPoints so they don't overlap on the node boundary.
 *
 * Example: if 2 arrows both enter CSN from the bottom at [0.5, 1],
 * spread them to [0.35, 1] and [0.65, 1].
 */

import type { RepresentationRule } from "./types";
import type { ExcalidrawSnapshot, ExcalidrawElement } from "../csn-to-excalidraw";
import { nodeEdgePos } from "../geometry";

type Side = "top" | "bottom" | "left" | "right";

function fpToSide(fp: [number, number]): Side {
  // Determine which side of the node this fixedPoint is on
  if (fp[1] <= 0.01) return "top";
  if (fp[1] >= 0.99) return "bottom";
  if (fp[0] <= 0.01) return "left";
  return "right";
}

interface ArrowEndpoint {
  arrowId: string;
  targetId: string;
  side: Side;
  isStart: boolean; // true = startBinding, false = endBinding
  fp: [number, number];
}

export const endpointSeparation: RepresentationRule = (
  snapshot: ExcalidrawSnapshot,
  ctx,
): ExcalidrawSnapshot => {
  // Collect all elbowed arrow endpoints
  const endpoints: ArrowEndpoint[] = [];

  for (const el of snapshot.elements) {
    if (el.type !== "arrow" || !(el as any).elbowed) continue;

    const startBinding = (el as any).startBinding;
    const endBinding = (el as any).endBinding;

    if (startBinding?.fixedPoint) {
      endpoints.push({
        arrowId: el.id,
        targetId: startBinding.elementId,
        side: fpToSide(startBinding.fixedPoint),
        isStart: true,
        fp: startBinding.fixedPoint,
      });
    }

    if (endBinding?.fixedPoint) {
      endpoints.push({
        arrowId: el.id,
        targetId: endBinding.elementId,
        side: fpToSide(endBinding.fixedPoint),
        isStart: false,
        fp: endBinding.fixedPoint,
      });
    }
  }

  // Group endpoints by (targetNode, side)
  const groups = new Map<string, ArrowEndpoint[]>();
  for (const ep of endpoints) {
    const key = `${ep.targetId}:${ep.side}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(ep);
  }

  // Find groups with >1 endpoint that need spreading
  const adjustments = new Map<string, Map<boolean, [number, number]>>(); // arrowId → (isStart → newFP)

  for (const eps of groups.values()) {
    if (eps.length <= 1) continue;

    const side = eps[0].side;
    const n = eps.length;

    // Spread fixedPoints evenly along the edge
    // For top/bottom: spread x from 0.2 to 0.8
    // For left/right: spread y from 0.2 to 0.8
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : 0.2 + (0.6 * i) / (n - 1);
      let newFP: [number, number];

      switch (side) {
        case "top":    newFP = [t, 0]; break;
        case "bottom": newFP = [t, 1]; break;
        case "left":   newFP = [0, t]; break;
        case "right":  newFP = [1, t]; break;
      }

      const ep = eps[i];
      if (!adjustments.has(ep.arrowId)) {
        adjustments.set(ep.arrowId, new Map());
      }
      adjustments.get(ep.arrowId)!.set(ep.isStart, newFP);
    }
  }

  if (adjustments.size === 0) return snapshot;

  // Apply adjustments: update fixedPoint in bindings and recompute waypoints
  const newElements = snapshot.elements.map((el) => {
    if (el.type !== "arrow" || !adjustments.has(el.id)) return el;

    const adj = adjustments.get(el.id)!;
    const newEl = { ...el };

    const startAdj = adj.get(true);
    const endAdj = adj.get(false);

    const startBinding = (el as any).startBinding;
    const endBinding = (el as any).endBinding;

    if (startAdj && startBinding) {
      (newEl as any).startBinding = { ...startBinding, fixedPoint: startAdj };
    }
    if (endAdj && endBinding) {
      (newEl as any).endBinding = { ...endBinding, fixedPoint: endAdj };
    }

    // Recompute first and last waypoints if we have node positions
    const points = (el as any).points as number[][];
    if (points && points.length >= 2) {
      const newPoints = points.map((p: number[]) => [...p]);

      if (startAdj && startBinding) {
        const srcNode = ctx.doc.nodes[startBinding.elementId];
        if (srcNode) {
          const newStart = nodeEdgePos(srcNode, startAdj);
          const oldOriginX = el.x;
          const oldOriginY = el.y;
          const dx = newStart[0] - oldOriginX;
          const dy = newStart[1] - oldOriginY;
          // Shift all points by the origin change
          for (const p of newPoints) {
            p[0] -= dx;
            p[1] -= dy;
          }
          newPoints[0] = [0, 0];
          newEl.x = newStart[0];
          newEl.y = newStart[1];
        }
      }

      if (endAdj && endBinding) {
        const tgtNode = ctx.doc.nodes[endBinding.elementId];
        if (tgtNode) {
          const newEnd = nodeEdgePos(tgtNode, endAdj);
          const lastIdx = newPoints.length - 1;
          newPoints[lastIdx] = [newEnd[0] - newEl.x, newEnd[1] - newEl.y];
        }
      }

      (newEl as any).points = newPoints;

      // Recompute bounding box
      let minX = 0, minY = 0, maxX = 0, maxY = 0;
      for (const [px, py] of newPoints) {
        minX = Math.min(minX, px);
        minY = Math.min(minY, py);
        maxX = Math.max(maxX, px);
        maxY = Math.max(maxY, py);
      }
      newEl.width = maxX - minX;
      newEl.height = maxY - minY;
    }

    return newEl;
  });

  return { ...snapshot, elements: newElements };
};
