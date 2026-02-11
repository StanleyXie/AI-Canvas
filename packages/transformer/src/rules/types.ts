/**
 * L2 Representation Rule types.
 *
 * Rules transform an Excalidraw snapshot for better visualization —
 * elbowed routing, overlap avoidance, label placement, etc.
 */

import type { CSNDocument } from "@canvas/csn";
import type { ExcalidrawSnapshot } from "../csn-to-excalidraw";
import type { BoundingBox, GapCorridor } from "../geometry";

/**
 * Context available to all representation rules.
 * Provides the original CSN document and precomputed spatial data.
 */
export interface RuleContext {
  /** The original CSN document (read-only). */
  readonly doc: CSNDocument;
  /** Which group each node belongs to (nodeId → groupId). */
  readonly nodeToGroup: ReadonlyMap<string, string>;
  /** Bounding box for each group. */
  readonly groupBounds: ReadonlyMap<string, BoundingBox>;
  /** Gap corridors between groups for arrow routing. */
  readonly gapCorridors: readonly GapCorridor[];
}

/**
 * A representation rule that transforms an Excalidraw snapshot.
 *
 * Rules are composable: applied in sequence via reduce.
 * Each rule receives the snapshot from the previous rule and the shared context.
 */
export type RepresentationRule = (
  snapshot: ExcalidrawSnapshot,
  ctx: RuleContext,
) => ExcalidrawSnapshot;
