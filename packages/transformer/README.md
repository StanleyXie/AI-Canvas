# @canvas/transformer

Format conversion pipeline for the Canvas Semantic Notation (CSN) ecosystem.

## Installation

```bash
pnpm add @canvas/transformer @canvas/csn
```

## Quick Start

```typescript
import { mermaidToCSN, csnToExcalidraw } from '@canvas/transformer';

// Mermaid → CSN → Excalidraw (full pipeline)
const mermaid = `graph LR\n  A[Start] --> B[End]`;
const csn = mermaidToCSN(mermaid);
const snapshot = csnToExcalidraw(csn);
```

## Architecture

The transformer implements a **layered architecture** for CSN → Excalidraw conversion:

### L1: Semantic Transform

Pure element conversion preserving semantic data. Maps CSN nodes/edges/groups to Excalidraw shapes/arrows/frames with:
- Shape/color/style lookup tables
- Edge-to-edge arrow clipping (`rectEdgePoint`)
- Bidirectional bindings (`startBinding`/`endBinding`)
- Group backgrounds and fractional indexing
- Text labels as bound elements

**Output**: Valid, viewable Excalidraw document. Can be rendered immediately.

### L2: Representation Rules

Composable post-processing functions for better visualization. Applied as a reduce pipeline:

```typescript
type RepresentationRule = (
  snapshot: ExcalidrawSnapshot,
  ctx: RuleContext
) => ExcalidrawSnapshot;

// Default pipeline
const DEFAULT_RULES = [
  elbowRouting,    // Cross-group arrows → orthogonal routing
  elbowLabels,     // Reposition labels on elbowed arrows
];

// Apply rules
const snapshot = csnToExcalidraw(csn); // Uses DEFAULT_RULES
const L1only = csnToExcalidraw(csn, { rules: [] }); // Skip L2
const custom = csnToExcalidraw(csn, { rules: [elbowRouting] }); // Custom pipeline
```

## L2 Rules

### `elbowRouting`

Converts cross-group arrows from straight lines to elbowed (right-angle) paths routed through gap corridors.

**Algorithm**:
1. Detect arrows crossing group boundaries (both source and target in different groups)
2. Find gap corridors between groups (horizontal = stacked, vertical = side-by-side)
3. Determine approach direction from corridor axis
4. Spread endpoints when multiple arrows share same node edge (0.2 to 0.8)
5. Compute corridor offsets for parallel arrows (70% of half-width margin)
6. Build orthogonal waypoints: exit source → corridor → enter target

**Output**: 4-point elbowed paths with `elbowed: true`, `fixedPoint` bindings, zero roundness.

**Example**:
```typescript
// Before: Straight arrow crossing Frontend→Core groups
// After: 4-point orthogonal path through horizontal gap at y=235
{
  id: "e13",
  type: "arrow",
  elbowed: true,
  points: [[0,0],[0,85],[385,85],[385,250]], // Down→Right→Down
  startBinding: { elementId: "Canvas", fixedPoint: [0.5, 1] }, // Bottom-center
  endBinding: { elementId: "CSN", fixedPoint: [0.5, 0] }, // Top-center
}
```

### `elbowLabels`

Repositions text labels on elbowed arrows to the midpoint of the longest segment.

**Algorithm**:
1. Find text elements bound to elbowed arrows (`containerId` set)
2. Compute absolute waypoints from arrow's points + origin
3. Find longest segment (max Euclidean distance between consecutive points)
4. Position label at segment midpoint

**Only affects elbowed arrows**. Straight arrows keep default label positioning.

### `endpointSeparation` (deprecated)

Originally a standalone rule for spreading arrows at shared endpoints. Now **integrated into `elbowRouting`** as Phase 2 (between corridor assignment and waypoint building). Still exported for backwards compatibility but not in `DEFAULT_RULES`.

## API Reference

### Conversion Functions

```typescript
// Mermaid → CSN
function mermaidToCSN(code: string): CSNDocument;

// CSN → Excalidraw (with L2 rules)
function csnToExcalidraw(
  doc: CSNDocument,
  options?: { rules?: RepresentationRule[] }
): ExcalidrawSnapshot;

// Excalidraw → CSN
function excalidrawToCSN(snapshot: ExcalidrawSnapshot): CSNDocument;

// CSN → Mermaid
function csnToMermaid(doc: CSNDocument): string;
```

### Layout

```typescript
// Apply Dagre force-directed layout to CSN nodes
function layoutCSN(doc: CSNDocument): CSNDocument;
```

### Geometry Utilities

```typescript
// Line-rectangle intersection for edge-to-edge arrows
function rectEdgePoint(
  x: number, y: number, w: number, h: number,
  x1: number, y1: number, x2: number, y2: number
): [number, number] | null;

// Compute node edge position from normalized fixedPoint [0..1, 0..1]
function nodeEdgePos(node: CSNNode, fp: [number, number]): [number, number];

// Compute bounding box for nodes or group
function computeBoundsFromNodes(nodes: CSNNode[]): BoundingBox;
function computeGroupBounds(group: CSNGroup, nodeMap: Record<string, CSNNode>): BoundingBox;

// Find gap corridors between groups for routing
function findGapCorridors(groupBounds: ReadonlyMap<string, BoundingBox>): GapCorridor[];

// Find longest segment midpoint in polyline
function longestSegmentMidpoint(points: [number, number][]): [number, number];
```

### L2 Rule System

```typescript
// Rule function type
type RepresentationRule = (
  snapshot: ExcalidrawSnapshot,
  ctx: RuleContext
) => ExcalidrawSnapshot;

// Rule context (precomputed spatial data)
interface RuleContext {
  readonly doc: CSNDocument;
  readonly nodeToGroup: ReadonlyMap<string, string>;
  readonly groupBounds: ReadonlyMap<string, BoundingBox>;
  readonly gapCorridors: readonly GapCorridor[];
}

// Build context from CSN document
function buildRuleContext(doc: CSNDocument): RuleContext;

// Apply rules in sequence
function applyRules(
  snapshot: ExcalidrawSnapshot,
  ctx: RuleContext,
  rules?: RepresentationRule[]
): ExcalidrawSnapshot;

// Default rules
const DEFAULT_RULES: RepresentationRule[];

// Individual rules
const elbowRouting: RepresentationRule;
const elbowLabels: RepresentationRule;
const endpointSeparation: RepresentationRule; // Deprecated
```

### Mapping Tables

```typescript
// Mermaid → CSN
const MERMAID_SHAPE_TO_CSN: Record<string, NodeShape>;
const MERMAID_STYLE_TO_CSN: Record<string, EdgeStyle>;

// CSN → Excalidraw
const CSN_SHAPE_TO_EXCALIDRAW: Record<NodeShape, ExcalidrawType>;
const CSN_COLOR_TO_EXCALIDRAW: Record<SemanticColor, string>;
const CSN_STYLE_TO_EXCALIDRAW_STROKE: Record<EdgeStyle, StrokeStyle>;

// Excalidraw → CSN
const EXCALIDRAW_TYPE_TO_CSN: Record<ExcalidrawType, NodeShape>;
const EXCALIDRAW_COLOR_TO_CSN: Record<string, SemanticColor>;
const EXCALIDRAW_STROKE_TO_CSN: Record<StrokeStyle, EdgeStyle>;
```

## Types

```typescript
// Gap corridor for routing
interface GapCorridor {
  axis: "horizontal" | "vertical";
  position: number; // X for vertical gaps, Y for horizontal gaps
  range: [number, number]; // Overlapping range on perpendicular axis
  width: number; // Gap width
  groupA: string;
  groupB: string;
}

// Bounding box
interface BoundingBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

// Excalidraw snapshot
interface ExcalidrawSnapshot {
  type: "excalidraw";
  version: 2;
  source: string;
  elements: ExcalidrawElement[];
  appState?: { viewBackgroundColor?: string };
  files?: any;
}
```

## Testing

```bash
# Run all tests
pnpm test

# Test categories
pnpm test mapping        # Shape/color/style mapping tables (10 tests)
pnpm test mermaid-to-csn # Mermaid parser (9 tests)
pnpm test csn-to-excalidraw # L1 transform (16 tests)
pnpm test excalidraw-to-csn # Reverse transform (6 tests)
pnpm test csn-to-mermaid # CSN→Mermaid (8 tests)
pnpm test round-trip     # Full pipeline fidelity (4 tests)
pnpm test geometry       # Geometry utilities (16 tests)
pnpm test rules/elbow-routing # Cross-group routing (7 tests)
pnpm test rules/elbow-labels # Label positioning (2 tests)
pnpm test rules/endpoint-separation # Endpoint spreading (2 tests)

# Total: 98 tests
```

## Examples

### Custom L2 Rule

```typescript
import { csnToExcalidraw, buildRuleContext } from '@canvas/transformer';
import type { RepresentationRule } from '@canvas/transformer';

// Custom rule: add shadow to all shapes
const addShadows: RepresentationRule = (snapshot, ctx) => {
  return {
    ...snapshot,
    elements: snapshot.elements.map(el =>
      ['rectangle', 'diamond', 'ellipse'].includes(el.type)
        ? { ...el, strokeWidth: 2, opacity: 90 }
        : el
    ),
  };
};

// Apply custom rules
const snapshot = csnToExcalidraw(csn, {
  rules: [elbowRouting, addShadows],
});
```

### Gap Corridor Detection

```typescript
import { computeGroupBounds, findGapCorridors } from '@canvas/transformer';

// Compute group bounding boxes
const groupBounds = new Map();
for (const [gid, group] of Object.entries(doc.groups)) {
  groupBounds.set(gid, computeGroupBounds(group, doc.nodes));
}

// Find all gap corridors
const corridors = findGapCorridors(groupBounds);

// Example corridor:
// {
//   axis: "horizontal",
//   position: 235,          // Y coordinate of gap
//   range: [30, 930],       // X range where groups overlap
//   width: 60,              // Gap height
//   groupA: "frontend",
//   groupB: "agent",
// }
```

## Performance

- **L1 transform**: O(N) where N = nodes + edges + groups
- **L2 elbowRouting**: O(E × C) where E = cross-group arrows, C = corridors (typically E,C < 20)
- **Gap corridor detection**: O(G²) where G = groups (typically G < 10)

Typical diagram (20 nodes, 4 groups): < 1ms for full L1+L2 pipeline.

## Design Decisions

### Why edge-to-edge arrows in L1?

Excalidraw loads JSON points as-is without clipping to node boundaries (unlike interactive editing). Without `rectEdgePoint`, arrows would extend into node centers, overlapping node labels and looking broken. We consider this a pragmatic L1 choice: output must be immediately viewable.

### Why integrate endpoint separation into elbowRouting?

Originally separate, but this caused bugs: `endpointSeparation` adjusted `fixedPoint` values after waypoints were built, producing diagonal lines on `elbowed: true` arrows. Integrating as Phase 2 (before waypoint building) ensures waypoints always match final fixedPoints.

### Why not use Excalidraw's built-in elbow mode?

Excalidraw's `elbowed: true` requires interactive dragging to set waypoints. JSON-loaded elbowed arrows need explicit `points` arrays. Our L2 rule computes waypoints algorithmically based on group topology.

## Contributing

See `../../TASKS.md` for project status and `../../design/CLAUDE.md` for development guidance.

## License

MIT
