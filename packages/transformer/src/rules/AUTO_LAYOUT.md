/**
 * Auto-Layout System — Complete Transformer Rules Documentation
 *
 * This document describes the complete auto-layout system that transforms
 * CSN documents into well-positioned Excalidraw diagrams.
 *
 * ## Architecture Overview
 *
 * The transformation happens in two phases:
 *
 * ### Phase 1: L1 Semantic Transform (csn-to-excalidraw.ts)
 * - Converts CSN nodes → Excalidraw shapes (rectangles, diamonds, ellipses)
 * - Creates text elements with estimated positions
 * - Builds arrows with initial straight-line routing
 * - Sets width/height to null for text (signals dimension calculation needed)
 *
 * ### Phase 2: L2 Representation Rules (rules/)
 * Applied in sequence to improve visual layout:
 *
 * 1. **elbowRouting** — Smart arrow routing across groups
 * 2. **elbowLabels** — Position labels on elbowed arrow segments  
 * 3. **textAlignment** — Center bound text within containers
 *
 * ## Rule Execution Order
 *
 * ```typescript
 * const snapshot = csnToExcalidraw(doc);  // L1 transform
 * // Result: Elements with estimated positions
 *
 * const ctx = buildRuleContext(doc);      // Precompute spatial data
 * const improved = applyRules(snapshot, ctx, DEFAULT_RULES);
 * // Result: Elements with optimized layout
 * 
 * // In ExcalidrawCanvas:
 * const measured = restoreElements(improved.elements);
 * // Result: Text dimensions calculated by browser
 *
 * // Re-apply textAlignment with actual dimensions:
 * const centered = textAlignment(measured);
 * // Result: Text perfectly centered in containers
 * ```
 *
 * ## Complete Auto-Layout Rules
 *
 * ### 1. Elbow Routing (elbow-routing.ts)
 *
 * **Purpose:** Convert straight arrows into elbowed paths when crossing group boundaries.
 *
 * **Algorithm:**
 * - Detects cross-group arrows (source and target in different groups)
 * - Finds routing corridors (gaps between groups)
 * - Generates waypoints for 90-degree elbow paths
 * - Includes endpoint separation to avoid overlapping arrows
 *
 * **Input:** Straight arrows
 * **Output:** Arrows with waypoint arrays for elbow routing
 *
 * **Example:**
 * ```
 * Before:  [Group A] ------> [Group B]  (straight line crosses group)
 * After:   [Group A] --|
 *                      |
 *                      |--> [Group B]  (elbow through gap)
 * ```
 *
 * ### 2. Elbow Labels (elbow-labels.ts)
 *
 * **Purpose:** Reposition arrow labels on the middle segment of elbowed paths.
 *
 * **Algorithm:**
 * - Finds arrows with waypoints (elbowed paths)
 * - Identifies middle segment of the path
 * - Positions label at segment midpoint
 * - Maintains perpendicular offset for readability
 *
 * **Input:** Arrows with waypoints + labels
 * **Output:** Labels positioned on middle elbow segment
 *
 * **Example:**
 * ```
 * Before:  [Group A] --|      (label at arrow start)
 *           "uses"     |
 *                      |--> [Group B]
 *
 * After:   [Group A] --|
 *                      | "uses"  (label on middle segment)
 *                      |--> [Group B]
 * ```
 *
 * ### 3. Text Alignment (text-alignment.ts)
 *
 * **Purpose:** Center bound text within container elements.
 *
 * **Algorithm:**
 * - Finds text elements with containerId set
 * - Locates parent container element
 * - Calculates centered position:
 *   - x = containerX + (containerWidth - textWidth) / 2
 *   - y = containerY + (containerHeight - textHeight) / 2
 *
 * **Input:** Text with measured dimensions from restoreElements()
 * **Output:** Text centered within containers
 *
 * **CRITICAL:** Must run AFTER restoreElements() calculates actual text dimensions.
 *
 * **Example:**
 * ```
 * Before:  +-------------+     After:  +-------------+
 *          |API Server   |             |             |
 *          |             |             | API Server  |  (centered)
 *          +-------------+             +-------------+
 * ```
 *
 * ## Integration with restoreElements()
 *
 * The text alignment rule has special interaction with Excalidraw's `restoreElements()`:
 *
 * **Three-Stage Pipeline:**
 *
 * 1. **Transformer** (this package):
 *    - Create text with x/y estimates or null
 *    - Set width/height to null
 *    - Apply elbow routing and label positioning
 *
 * 2. **restoreElements()** (Excalidraw):
 *    - Measure text using browser font APIs
 *    - Calculate actual width/height based on font metrics
 *    - Does NOT adjust x/y positions for bound text
 *
 * 3. **Post-Restore Alignment** (ExcalidrawCanvas):
 *    - Re-apply textAlignment with measured dimensions
 *    - Center text using actual width/height
 *    - Result: Perfect centering
 *
 * ## Lesson Learned: Text Positioning
 *
 * Initial attempts tried:
 * - ❌ Estimating text width: `text.length * 0.6 * fontSize` (inaccurate)
 * - ❌ Providing x/y before measurement (wrong dimensions)
 * - ❌ Using null x/y and expecting Excalidraw to center (doesn't happen)
 *
 * Final solution:
 * - ✅ Use null for initial width/height (signals measurement)
 * - ✅ Let restoreElements() measure actual dimensions
 * - ✅ Apply textAlignment AFTER measurement with real dimensions
 *
 * ## Spatial Context (RuleContext)
 *
 * Rules share precomputed spatial data via `RuleContext`:
 *
 * ```typescript
 * interface RuleContext {
 *   doc: CSNDocument;              // Original CSN
 *   nodeToGroup: Map<string, string>;  // Node → Group lookup
 *   groupBounds: Map<string, BoundingBox>;  // Group bounding boxes
 *   gapCorridors: GapCorridor[];   // Routing paths between groups
 * }
 * ```
 *
 * This avoids redundant calculations and enables rules to make spatial decisions.
 *
 * ## Adding New Rules
 *
 * To add a new auto-layout rule:
 *
 * 1. Create `rules/my-rule.ts`:
 * ```typescript
 * export const myRule: RepresentationRule = (snapshot, ctx) => {
 *   const elements = snapshot.elements.map(el => {
 *     // Transform element...
 *     return modifiedElement;
 *   });
 *   return { ...snapshot, elements };
 * };
 * ```
 *
 * 2. Add to `rules/index.ts`:
 * ```typescript
 * export { myRule } from './my-rule';
 * export const DEFAULT_RULES = [
 *   elbowRouting,
 *   elbowLabels,
 *   textAlignment,
 *   myRule,  // Add in correct order
 * ];
 * ```
 *
 * 3. Consider dependencies:
 *    - Does your rule need data from previous rules?
 *    - Should it run before or after existing rules?
 *    - Does it modify elements that other rules depend on?
 *
 * ## Performance Considerations
 *
 * - Rules are applied sequentially (not parallelizable)
 * - Each rule creates a new snapshot (immutable)
 * - Spatial context is precomputed once
 * - Typical overhead: <10ms for medium diagrams
 *
 * ## Testing
 *
 * All rules are tested in `__tests__/csn-to-excalidraw.test.ts`:
 * - Unit tests for individual rules
 * - Integration tests for rule combinations
 * - Regression tests for known edge cases
 *
 * ## Files
 *
 * - `csn-to-excalidraw.ts` — L1 semantic transform
 * - `rules/index.ts` — Rule composition and defaults
 * - `rules/types.ts` — Rule type definitions
 * - `rules/elbow-routing.ts` — Arrow routing across groups
 * - `rules/elbow-labels.ts` — Label positioning on elbowed arrows
 * - `rules/text-alignment.ts` — Text centering in containers
 * - `rules/endpoint-separation.ts` — Prevent overlapping arrow endpoints
 * - `geometry.ts` — Spatial utilities (bounds, corridors, intersections)
 */

// This file is documentation only. See individual rule files for implementations.
