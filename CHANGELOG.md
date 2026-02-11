# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [Unreleased]

### Added
- **L1/L2 Layered Transform Architecture** (2025-02-08)
  - Separated CSN → Excalidraw pipeline into two layers:
    - **L1 (Semantic Transform)**: Pure element conversion, preserves semantic data
    - **L2 (Representation Rules)**: Composable post-processing for better visualization
  - New `RepresentationRule` type for L2 rules: `(snapshot, ctx) => snapshot`
  - New `RuleContext` with precomputed spatial data: `nodeToGroup`, `groupBounds`, `gapCorridors`
  - `csnToExcalidraw()` now accepts `options?: { rules?: RepresentationRule[] }`
  - Default rule pipeline: `[elbowRouting, elbowLabels]`

- **L2 Rules**:
  - `elbowRouting` - Cross-group elbowed arrow routing through gap corridors
    - Detects arrows crossing group boundaries
    - Finds horizontal/vertical gap corridors between groups
    - Computes orthogonal waypoints based on corridor axis
    - Integrated endpoint separation (spreads arrows at shared edges, 0.2-0.8)
    - Corridor offset for parallel arrows (70% margin)
  - `elbowLabels` - Repositions labels on longest segment of elbowed arrows
  - `endpointSeparation` - (deprecated) Now integrated into `elbowRouting`

- **Geometry Utilities** (`packages/transformer/src/geometry.ts`):
  - `nodeEdgePos(node, fixedPoint)` - Compute edge position from normalized coordinates
  - `computeGroupBounds(group, nodeMap)` - Bounding box for group
  - `findGapCorridors(groupBounds)` - Detect horizontal/vertical gaps between groups
  - `longestSegmentMidpoint(points)` - Find longest segment in polyline
  - Extracted `rectEdgePoint` and `computeBoundsFromNodes` from csn-to-excalidraw.ts

- **Test Coverage**:
  - 16 geometry tests (`__tests__/geometry.test.ts`)
  - 7 elbow routing tests (`__tests__/rules/elbow-routing.test.ts`)
  - 2 elbow labels tests (`__tests__/rules/elbow-labels.test.ts`)
  - 2 endpoint separation tests (`__tests__/rules/endpoint-separation.test.ts`)
  - **Total: 98 tests** (up from 71)

### Changed
- **`csnToExcalidraw()` signature**:
  - Before: `csnToExcalidraw(doc: CSNDocument): ExcalidrawSnapshot`
  - After: `csnToExcalidraw(doc: CSNDocument, options?: { rules?: RepresentationRule[] }): ExcalidrawSnapshot`
  - Default behavior unchanged (applies DEFAULT_RULES)
  - Pass `{ rules: [] }` for L1-only output

- **`generate-architecture.ts` simplified**:
  - Before: 308 lines with 140+ lines of hardcoded post-processing
  - After: 156 lines (49% reduction)
  - All post-processing moved to reusable L2 rules
  - Now just: `const snapshot = csnToExcalidraw(csn);`

- **Architecture diagram output**:
  - 5 elbowed cross-group arrows with automatic orthogonal routing
  - e12 (Chat→Orch), e13 (Canvas→CSN), e14 (Orch→CSN), e15 (Valid→CSN), e16 (MCPSrv→CSN)
  - All routes use 4-point paths through gap corridors
  - Endpoint separation prevents overlaps (e14/e15 both target CSN left edge at 0.2 and 0.8)

### Fixed
- **Endpoint separation integration** (2025-02-08)
  - Fixed bug where standalone `endpointSeparation` rule adjusted fixedPoints after waypoints were built
  - Result was diagonal lines on `elbowed: true` arrows (e.g., e14 had 2 points instead of 4)
  - Solution: Integrated endpoint separation as Phase 2 in `elbowRouting`, before waypoint building
  - Waypoints now always consistent with final fixedPoints

- **Corridor approach direction** (2025-02-08)
  - Fixed bug where `determineApproach` computed routing direction from group center dx/dy
  - Caused e13 (Canvas→CSN) to route LEFT first (wrong corridor usage)
  - Solution: Derive direction FROM corridor axis, not group positions
    - Horizontal corridor (stacked groups) → vertical routing
    - Vertical corridor (side-by-side groups) → horizontal routing

## [0.1.0] - 2025-02-07

### Added
- **Excalidraw Migration** - Complete replacement of tldraw with Excalidraw (MIT license)
  - CSN → Excalidraw transformer with shape/color/style mappings
  - Excalidraw → CSN reverse transformer
  - Edge-to-edge arrow clipping via `rectEdgePoint`
  - Bidirectional bindings with `startBinding`/`endBinding`
  - Group backgrounds and fractional indexing
  - Text labels as bound elements

### Removed
- tldraw v4 dependency (proprietary license)
- All tldraw-specific types and transformers

### Changed
- Text labels: Separate `text` elements with `containerId` (was: embedded `richText`)
- Bindings: Arrow properties (was: separate binding records)
- Groups: `groupIds` array with absolute positions (was: `parentId` with relative positions)
- Colors: Hex values (was: named colors)

## [0.0.1] - 2025-02-06

### Added
- **CSN (Canvas Semantic Notation)** type system (`@canvas/csn`)
  - TypeScript types: `CSNDocument`, `CSNNode`, `CSNEdge`, `CSNGroup`
  - Schema + semantic validation (14 tests)
  - Factory helpers and fixtures (SIMPLE_3_NODE, DIAMOND_FLOW, GROUPED_ARCHITECTURE)

- **Format Converters** (`@canvas/transformer`)
  - Mermaid → CSN parser with custom regex (9 tests)
  - CSN → Mermaid serializer (8 tests)
  - Dagre force-directed layout
  - Round-trip fidelity tests (4 tests)
  - Shape/color/style mapping tables (10 tests)

- **Web Viewer** (`apps/web`)
  - Next.js 16 app with Excalidraw integration
  - Routes: `/`, `/architecture`, `/demo`
  - Snapshot generators for architecture and demo diagrams

- **Project Infrastructure**
  - pnpm monorepo with workspace dependencies
  - TypeScript ESM (`"module": "nodenext"`)
  - Vitest test runner
  - Turbo build system

### Documentation
- Design doc: `design/2025-02-06-human-ai-canvas-design.md`
- Implementation plan: `design/2025-02-06-implementation-plan.md`
- Research report: `design/research-report.md`
- Task tracking: `TASKS.md`
- Claude guidance: `design/CLAUDE.md`
