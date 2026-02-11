/**
 * L2 Rule: Cross-group elbowed arrow routing.
 *
 * Detects arrows that cross group boundaries and converts them from
 * straight lines to elbowed (right-angle) paths routed through gap
 * corridors between groups.
 *
 * Only activates when BOTH source and target nodes are in different groups.
 * Ungrouped nodes are left as straight-line arrows.
 */

import type { RepresentationRule, RuleContext } from "./types";
import type { ExcalidrawElement, ExcalidrawSnapshot } from "../csn-to-excalidraw";
import type { GapCorridor, BoundingBox } from "../geometry";
import { nodeEdgePos } from "../geometry";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Check if an arrow crosses between two different groups. */
function isCrossGroup(arrow: ExcalidrawElement, ctx: RuleContext): boolean {
  const startId = (arrow as any).startBinding?.elementId;
  const endId = (arrow as any).endBinding?.elementId;
  if (!startId || !endId) return false;
  const startGroup = ctx.nodeToGroup.get(startId);
  const endGroup = ctx.nodeToGroup.get(endId);
  if (!startGroup || !endGroup) return false;
  return startGroup !== endGroup;
}

/** Find corridor(s) connecting two groups. */
function findCorridorsBetween(
  groupA: string,
  groupB: string,
  corridors: readonly GapCorridor[],
): GapCorridor[] {
  return corridors.filter(
    (c) =>
      (c.groupA === groupA && c.groupB === groupB) ||
      (c.groupA === groupB && c.groupB === groupA),
  );
}

/**
 * Determine the exit fixedPoint on source and entry fixedPoint on target
 * based on the corridor axis between their groups.
 *
 * The corridor axis determines the routing direction:
 * - horizontal corridor (groups stacked) → route vertically through it
 * - vertical corridor (groups side by side) → route horizontally through it
 */
function determineApproach(
  srcGroup: BoundingBox,
  tgtGroup: BoundingBox,
  corridor: GapCorridor,
): { exitFP: [number, number]; entryFP: [number, number]; direction: "horizontal" | "vertical" } {
  if (corridor.axis === "horizontal") {
    // Horizontal gap = groups stacked vertically → route vertically
    const srcCY = srcGroup.y + srcGroup.h / 2;
    const tgtCY = tgtGroup.y + tgtGroup.h / 2;
    return srcCY < tgtCY
      ? { exitFP: [0.5, 1], entryFP: [0.5, 0], direction: "vertical" }
      : { exitFP: [0.5, 0], entryFP: [0.5, 1], direction: "vertical" };
  } else {
    // Vertical gap = groups side by side → route horizontally
    const srcCX = srcGroup.x + srcGroup.w / 2;
    const tgtCX = tgtGroup.x + tgtGroup.w / 2;
    return srcCX < tgtCX
      ? { exitFP: [1, 0.5], entryFP: [0, 0.5], direction: "horizontal" }
      : { exitFP: [0, 0.5], entryFP: [1, 0.5], direction: "horizontal" };
  }
}

/**
 * Build orthogonal waypoints from source node edge to target node edge
 * through a gap corridor.
 */
function buildWaypoints(
  srcEdge: [number, number],
  tgtEdge: [number, number],
  corridor: GapCorridor,
  direction: "horizontal" | "vertical",
): [number, number][] {
  if (direction === "horizontal") {
    // Route through vertical corridor (groups are side by side)
    const gapX = corridor.position;
    if (Math.abs(srcEdge[1] - tgtEdge[1]) < 1) {
      // Same Y — straight horizontal through gap
      return [srcEdge, tgtEdge];
    }
    // L-shaped: horizontal to gap, vertical through gap, horizontal to target
    return [srcEdge, [gapX, srcEdge[1]], [gapX, tgtEdge[1]], tgtEdge];
  } else {
    // Route through horizontal corridor (groups are stacked)
    const gapY = corridor.position;
    if (Math.abs(srcEdge[0] - tgtEdge[0]) < 1) {
      // Same X — straight vertical through gap
      return [srcEdge, tgtEdge];
    }
    // L-shaped: vertical to gap, horizontal through gap, vertical to target
    return [srcEdge, [srcEdge[0], gapY], [tgtEdge[0], gapY], tgtEdge];
  }
}

/**
 * Pick the best corridor between two groups.
 * Prefers the corridor with the widest gap for best routing.
 */
function pickBestCorridor(
  corridors: GapCorridor[],
): GapCorridor | undefined {
  if (corridors.length === 0) return undefined;
  if (corridors.length === 1) return corridors[0];
  // Pick widest corridor for best routing
  return corridors.reduce((best, c) => c.width > best.width ? c : best);
}

// ---------------------------------------------------------------------------
// Corridor offset tracking
// ---------------------------------------------------------------------------

interface CorridorUsage {
  corridor: GapCorridor;
  arrowIds: string[];
}

/**
 * Compute offset positions for parallel arrows sharing a corridor.
 * Spreads arrows evenly across the corridor width.
 */
function computeCorridorOffsets(
  usages: Map<string, CorridorUsage>,
): Map<string, number> {
  const offsets = new Map<string, number>();

  for (const usage of usages.values()) {
    const n = usage.arrowIds.length;
    if (n <= 1) {
      // Single arrow — use corridor midline
      if (n === 1) offsets.set(usage.arrowIds[0], usage.corridor.position);
      continue;
    }
    // Spread evenly across corridor width
    const halfWidth = usage.corridor.width / 2;
    const start = usage.corridor.position - halfWidth * 0.7; // 70% of half-width for margin
    const step = (halfWidth * 1.4) / (n - 1);
    for (let i = 0; i < n; i++) {
      offsets.set(usage.arrowIds[i], start + step * i);
    }
  }

  return offsets;
}

// ---------------------------------------------------------------------------
// Main rule
// ---------------------------------------------------------------------------

function corridorKey(c: GapCorridor): string {
  const ids = [c.groupA, c.groupB].sort();
  return `${ids[0]}:${ids[1]}:${c.axis}`;
}

export const elbowRouting: RepresentationRule = (
  snapshot: ExcalidrawSnapshot,
  ctx: RuleContext,
): ExcalidrawSnapshot => {
  if (!ctx.doc.groups || Object.keys(ctx.doc.groups).length === 0) {
    return snapshot;
  }

  // Phase 1: identify cross-group arrows and assign corridors
  const crossGroupArrows: {
    arrow: ExcalidrawElement;
    srcGroupId: string;
    tgtGroupId: string;
    corridor: GapCorridor;
    direction: "horizontal" | "vertical";
    exitFP: [number, number];
    entryFP: [number, number];
  }[] = [];

  const corridorUsages = new Map<string, CorridorUsage>();

  for (const el of snapshot.elements) {
    if (el.type !== "arrow" || !isCrossGroup(el, ctx)) continue;

    const srcId = (el as any).startBinding.elementId as string;
    const tgtId = (el as any).endBinding.elementId as string;
    const srcGroupId = ctx.nodeToGroup.get(srcId)!;
    const tgtGroupId = ctx.nodeToGroup.get(tgtId)!;

    const srcBounds = ctx.groupBounds.get(srcGroupId);
    const tgtBounds = ctx.groupBounds.get(tgtGroupId);
    if (!srcBounds || !tgtBounds) continue;

    const corridors = findCorridorsBetween(srcGroupId, tgtGroupId, ctx.gapCorridors);
    const corridor = pickBestCorridor(corridors);

    if (!corridor) continue; // No gap — leave as straight line

    const { exitFP, entryFP, direction } = determineApproach(srcBounds, tgtBounds, corridor);
    crossGroupArrows.push({ arrow: el, srcGroupId, tgtGroupId, corridor, direction, exitFP, entryFP });

    // Track corridor usage for offset
    const key = corridorKey(corridor);
    if (!corridorUsages.has(key)) {
      corridorUsages.set(key, { corridor, arrowIds: [] });
    }
    corridorUsages.get(key)!.arrowIds.push(el.id);
  }

  if (crossGroupArrows.length === 0) return snapshot;

  // Phase 2: endpoint separation — spread fixedPoints when multiple arrows
  // share the same node edge (must happen BEFORE waypoint building)
  {
    type Side = "top" | "bottom" | "left" | "right";
    const fpToSide = (fp: [number, number]): Side => {
      if (fp[1] <= 0.01) return "top";
      if (fp[1] >= 0.99) return "bottom";
      if (fp[0] <= 0.01) return "left";
      return "right";
    };

    // Group entry endpoints by (targetId, side)
    const entryGroups = new Map<string, { idx: number; side: Side }[]>();
    for (let i = 0; i < crossGroupArrows.length; i++) {
      const info = crossGroupArrows[i];
      const tgtId = (info.arrow as any).endBinding.elementId as string;
      const side = fpToSide(info.entryFP);
      const key = `${tgtId}:${side}`;
      if (!entryGroups.has(key)) entryGroups.set(key, []);
      entryGroups.get(key)!.push({ idx: i, side });
    }

    for (const eps of entryGroups.values()) {
      if (eps.length <= 1) continue;
      const side = eps[0].side;
      const n = eps.length;
      for (let i = 0; i < n; i++) {
        const t = 0.2 + (0.6 * i) / (n - 1);
        const info = crossGroupArrows[eps[i].idx];
        switch (side) {
          case "top":    info.entryFP = [t, 0]; break;
          case "bottom": info.entryFP = [t, 1]; break;
          case "left":   info.entryFP = [0, t]; break;
          case "right":  info.entryFP = [1, t]; break;
        }
      }
    }

    // Group exit endpoints by (sourceId, side)
    const exitGroups = new Map<string, { idx: number; side: Side }[]>();
    for (let i = 0; i < crossGroupArrows.length; i++) {
      const info = crossGroupArrows[i];
      const srcId = (info.arrow as any).startBinding.elementId as string;
      const side = fpToSide(info.exitFP);
      const key = `${srcId}:${side}`;
      if (!exitGroups.has(key)) exitGroups.set(key, []);
      exitGroups.get(key)!.push({ idx: i, side });
    }

    for (const eps of exitGroups.values()) {
      if (eps.length <= 1) continue;
      const side = eps[0].side;
      const n = eps.length;
      for (let i = 0; i < n; i++) {
        const t = 0.2 + (0.6 * i) / (n - 1);
        const info = crossGroupArrows[eps[i].idx];
        switch (side) {
          case "top":    info.exitFP = [t, 0]; break;
          case "bottom": info.exitFP = [t, 1]; break;
          case "left":   info.exitFP = [1, t]; break;
          case "right":  info.exitFP = [1, t]; break;
        }
      }
    }
  }

  // Phase 3: compute corridor offsets for parallel arrows
  const offsets = computeCorridorOffsets(corridorUsages);

  // Phase 4: build elbowed arrow elements
  const modifiedIds = new Set(crossGroupArrows.map((a) => a.arrow.id));
  const newElements = snapshot.elements.map((el) => {
    if (!modifiedIds.has(el.id)) return el;

    const info = crossGroupArrows.find((a) => a.arrow.id === el.id)!;
    const srcId = (el as any).startBinding.elementId as string;
    const tgtId = (el as any).endBinding.elementId as string;
    const srcNode = ctx.doc.nodes[srcId];
    const tgtNode = ctx.doc.nodes[tgtId];
    if (!srcNode || !tgtNode) return el;

    const srcEdge = nodeEdgePos(srcNode, info.exitFP);
    const tgtEdge = nodeEdgePos(tgtNode, info.entryFP);

    // Use corridor with offset
    const offset = offsets.get(el.id) ?? info.corridor.position;
    const offsetCorridor = { ...info.corridor, position: offset };

    const absPoints = buildWaypoints(srcEdge, tgtEdge, offsetCorridor, info.direction);

    // Convert to relative points from arrow origin
    const [originX, originY] = absPoints[0];
    const relPoints = absPoints.map(([ax, ay]) => [ax - originX, ay - originY]);

    // Compute bounding box
    let minX = 0, minY = 0, maxX = 0, maxY = 0;
    for (const [px, py] of relPoints) {
      minX = Math.min(minX, px);
      minY = Math.min(minY, py);
      maxX = Math.max(maxX, px);
      maxY = Math.max(maxY, py);
    }

    return {
      ...el,
      x: originX,
      y: originY,
      width: maxX - minX,
      height: maxY - minY,
      elbowed: true,
      points: relPoints,
      roundness: null,
      roughness: 0,
      fixedSegments: null,
      startBinding: {
        ...(el as any).startBinding,
        fixedPoint: info.exitFP,
      },
      endBinding: {
        ...(el as any).endBinding,
        fixedPoint: info.entryFP,
      },
    };
  });

  return { ...snapshot, elements: newElements };
};
