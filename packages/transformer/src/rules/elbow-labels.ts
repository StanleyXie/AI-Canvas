/**
 * L2 Rule: Elbowed arrow label positioning.
 *
 * Repositions text labels on elbowed arrows to sit at the midpoint of
 * the longest segment, rather than the straight-line midpoint.
 *
 * Only affects text elements whose containerId points to an elbowed arrow.
 */

import type { RepresentationRule } from "./types";
import type { ExcalidrawSnapshot } from "../csn-to-excalidraw";
import { longestSegmentMidpoint } from "../geometry";

export const elbowLabels: RepresentationRule = (
  snapshot: ExcalidrawSnapshot,
): ExcalidrawSnapshot => {
  // Build lookup of elbowed arrows
  const elbowedArrows = new Map<string, { x: number; y: number; points: number[][] }>();
  for (const el of snapshot.elements) {
    if (el.type === "arrow" && (el as any).elbowed) {
      elbowedArrows.set(el.id, {
        x: el.x,
        y: el.y,
        points: (el as any).points as number[][],
      });
    }
  }

  if (elbowedArrows.size === 0) return snapshot;

  const newElements = snapshot.elements.map((el) => {
    if (el.type !== "text") return el;
    const containerId = (el as any).containerId as string | null;
    if (!containerId) return el;

    const arrow = elbowedArrows.get(containerId);
    if (!arrow || arrow.points.length <= 2) return el;

    // Convert relative points to absolute
    const absPoints: [number, number][] = arrow.points.map(
      ([px, py]: number[]) => [arrow.x + px, arrow.y + py] as [number, number],
    );

    const mid = longestSegmentMidpoint(absPoints);

    return {
      ...el,
      x: mid.x - (el.width ?? 0) / 2,
      y: mid.y - (el.height ?? 0) / 2,
    };
  });

  return { ...snapshot, elements: newElements };
};
