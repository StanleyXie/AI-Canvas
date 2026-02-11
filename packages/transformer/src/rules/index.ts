/**
 * L2 Representation Rules — composition and defaults.
 *
 * Rules are applied in sequence after the L1 semantic transform.
 * Order matters: routing must happen before label positioning.
 */

import type { CSNDocument } from '@canvas/csn';
import type { ExcalidrawSnapshot } from '../csn-to-excalidraw';
import type { RepresentationRule, RuleContext } from './types';
import { computeGroupBounds, findGapCorridors } from '../geometry';
import type { BoundingBox } from '../geometry';

import { elbowRouting } from './elbow-routing';
import { elbowLabels } from './elbow-labels';
import { endpointSeparation } from './endpoint-separation';
import { textAlignment } from './text-alignment';

export type { RepresentationRule, RuleContext } from './types';
export { elbowRouting, elbowLabels, endpointSeparation, textAlignment };

/**
 * Default L2 rules applied in sequence:
 * 1. elbowRouting — cross-group arrows → elbowed paths
 * 2. elbowLabels — reposition labels on elbowed segments
 * 3. textAlignment — center bound text within containers
 */
export const DEFAULT_RULES: RepresentationRule[] = [
  elbowRouting,
  elbowLabels,
  textAlignment,
];

/** Apply a sequence of representation rules to a snapshot. */
export function applyRules(
  snapshot: ExcalidrawSnapshot,
  ctx: RuleContext,
  rules: RepresentationRule[] = DEFAULT_RULES,
): ExcalidrawSnapshot {
  return rules.reduce((snap, rule) => rule(snap, ctx), snapshot);
}

/**
 * Build a RuleContext from a CSN document.
 *
 * Precomputes spatial data needed by rules:
 * nodeToGroup, groupBounds, and gap corridors.
 */
export function buildRuleContext(doc: CSNDocument): RuleContext {
  const nodeToGroup = new Map<string, string>();
  const groupBounds = new Map<string, BoundingBox>();

  if (doc.groups) {
    for (const [groupId, group] of Object.entries(doc.groups)) {
      for (const nodeId of group.contains) {
        nodeToGroup.set(nodeId, groupId);
      }
      groupBounds.set(groupId, computeGroupBounds(group, doc.nodes));
    }
  }

  const gapCorridors = findGapCorridors(groupBounds);

  return { doc, nodeToGroup, groupBounds, gapCorridors };
}
