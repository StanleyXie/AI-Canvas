# MVP-1 Task Exchange

## Project Info

- **Root**: `/Users/stanleyxie/Workspace/Projects/research/canvas/`
- **Monorepo**: pnpm workspaces, TypeScript ESM (`"module": "nodenext"`), Vitest
- **Test command**: `npx vitest run` (from project root)
- **Canvas engine**: Excalidraw (MIT license)

## Package Structure

```
packages/
├── csn/src/              # @canvas/csn - types, validation, fixtures
├── transformer/src/      # @canvas/transformer - all format converters
├── agent/src/            # @canvas/agent (NOT YET CREATED)
├── mcp-server/src/       # @canvas/mcp-server (NOT YET CREATED)
└── shared/src/           # @canvas/shared
apps/
└── web/src/              # Next.js web viewer (Excalidraw-based)
```

## Completed Tasks

| # | Task | Files | Tests |
|---|------|-------|-------|
| T1.1 | CSN TypeScript type definitions | `csn/src/types.ts` | 4 |
| T1.2 | CSN validation (schema + semantic) | `csn/src/validate.ts` | 14 |
| T1.3 | CSN factory helpers & fixtures | `csn/src/fixtures.ts` | - |
| T2.4 | Shape & style mapping tables | `transformer/src/mapping.ts` | 10 |
| T2.1 | Mermaid parser (custom regex) | `transformer/src/mermaid-to-csn.ts` | 9 |
| T2.2+T2.3 | Mermaid→CSN + Dagre layout | `transformer/src/layout.ts` | - |
| T3.1-T3.4 | CSN→Excalidraw L1 transformer | `transformer/src/csn-to-excalidraw.ts` | 16 |
| T3.6 | L2 Representation Rules | `transformer/src/rules/` | 11 |
| T3.7 | Geometry utilities | `transformer/src/geometry.ts` | 16 |
| T3.5 | Excalidraw→CSN reverse transformer | `transformer/src/excalidraw-to-csn.ts` | 6 |
| T5.1 | CSN→Mermaid transformer | `transformer/src/csn-to-mermaid.ts` | 8 |
| T5.2 | Round-trip fidelity tests | `transformer/src/__tests__/round-trip.test.ts` | 4 |
| T6.1 | Web viewer with Excalidraw | `apps/web/src/components/ExcalidrawCanvas.tsx` | - |
| T4.1 | Agent interfaces & types | `agent/src/types.ts` | - |
| T4.2 | Claude & OpenAI adapters | `agent/src/{claude,openai}.ts` | - |
| T4.3 | Prompt engineering | `agent/src/prompts.ts` | 8 |
| T4.4 | Validation loop | `agent/src/validate-loop.ts` | 5 |
| T6.2 | CI/CD & Automated Releases | `.github/workflows/ci.yml` | - |

**Total: 111 tests passing across 14 test files**

## Remaining Tasks

### Wave 4 (Agent adapter layer)

**COMPLETED** - See T4.1-T4.4 in table above.

### Wave 5 (Web viewer enhancements)

#### TASK-E: Enhanced web viewer
- **Package**: `apps/web/` (Next.js app)
- **Priority**: MEDIUM
- **Files**:
  - `apps/web/src/app/page.tsx` - Main page with canvas + prompt input
  - `apps/web/src/components/ExcalidrawCanvas.tsx` - Excalidraw wrapper, accepts snapshot prop
  - `apps/web/src/app/components/PromptInput.tsx` - Text input + submit
  - `apps/web/src/app/components/AgentSelect.tsx` - Agent dropdown
- **Dependencies**: `@excalidraw/excalidraw`, `@canvas/transformer`, `@canvas/agent`
- **Depends on**: TASK-D

### Wave 6 (MCP server)

#### TASK-F: MCP server
- **Package**: `@canvas/mcp-server` (NEW)
- **Priority**: LOW
- **Files**:
  - `packages/mcp-server/src/index.ts` - stdio transport setup
  - `packages/mcp-server/src/tools.ts` - `canvas_read` and `canvas_write` tools
  - `packages/mcp-server/src/state.ts` - In-memory canvas state
- **Dependencies**: `@modelcontextprotocol/sdk`, `@canvas/transformer`, `@canvas/agent`
- **Depends on**: TASK-D

### Wave 7 (Continuous Deployment & Distribution)

#### TASK-G: Release Automation
- **Status**: **IN PROGRESS**
- **Completed**:
  - GitHub Actions CI/CD pipeline (`ci.yml`)
  - Automated Release tagging (`v1.0.0.X`)
  - Release notes generation via `gh release`
- **Remaining**:
  - **Homebrew Publishing**: Requires a CLI entry point (binary or `bin` script).
  - **NPM Distribution**: Requires setting up `@canvas` scope on NPM.
  - **Vercel/Production Deployment**: Requires environment secret configuration.

## Key Files Reference

| File | Purpose | Exports |
|------|---------|---------|
| `csn/src/types.ts` | CSN type system | `CSNDocument`, `CSNNode`, `CSNEdge`, `CSNGroup`, `Direction`, `NodeShape`, `EdgeStyle`, `SemanticColor` |
| `csn/src/validate.ts` | Validation | `validateCSN(doc): ValidationResult` |
| `csn/src/fixtures.ts` | Test data | `createDocument()`, `createNode()`, `createEdge()`, `SIMPLE_3_NODE`, `DIAMOND_FLOW`, `GROUPED_ARCHITECTURE` |
| `transformer/src/mapping.ts` | Lookup tables | `MERMAID_SHAPE_TO_CSN`, `CSN_SHAPE_TO_EXCALIDRAW`, `CSN_COLOR_TO_EXCALIDRAW`, `EXCALIDRAW_TYPE_TO_CSN`, `EXCALIDRAW_COLOR_TO_CSN`, `EXCALIDRAW_STROKE_TO_CSN`, etc. |
| `transformer/src/mermaid-to-csn.ts` | Mermaid parser | `mermaidToCSN(code): CSNDocument` |
| `transformer/src/layout.ts` | Dagre layout | `layoutCSN(doc): CSNDocument` |
| `transformer/src/csn-to-excalidraw.ts` | CSN→Excalidraw (L1) | `csnToExcalidraw(doc, options?): ExcalidrawSnapshot` |
| `transformer/src/geometry.ts` | Geometry utils | `rectEdgePoint`, `computeGroupBounds`, `findGapCorridors`, `nodeEdgePos`, `longestSegmentMidpoint` |
| `transformer/src/rules/index.ts` | L2 rule system | `DEFAULT_RULES`, `applyRules`, `buildRuleContext`, `RepresentationRule`, `RuleContext` |
| `transformer/src/rules/elbow-routing.ts` | Cross-group elbowed arrows | `elbowRouting: RepresentationRule` (includes endpoint separation) |
| `transformer/src/rules/elbow-labels.ts` | Label repositioning | `elbowLabels: RepresentationRule` |
| `transformer/src/rules/endpoint-separation.ts` | Endpoint spreading (deprecated) | `endpointSeparation: RepresentationRule` (now integrated in elbow-routing) |
| `transformer/src/excalidraw-to-csn.ts` | Excalidraw→CSN | `excalidrawToCSN(snapshot): CSNDocument` |
| `transformer/src/csn-to-mermaid.ts` | CSN→Mermaid | `csnToMermaid(doc): string` |

## Migration History

### tldraw → Excalidraw Migration (2025-02-07)

**Reason**: tldraw v4 uses a proprietary license ($6,000/year) with watermark enforcement. Excalidraw (MIT license) was chosen as replacement.

**Scope**: 16 source files modified/renamed, 3 data files regenerated, 7 doc files updated, npm dependency swapped (`tldraw` → `@excalidraw/excalidraw`).

**Key format differences**:
- Text labels: tldraw embedded as `richText` in shape props → Excalidraw uses separate `text` elements with `containerId`
- Bindings: tldraw used separate `binding` records → Excalidraw uses `startBinding`/`endBinding` on arrow elements
- Groups: tldraw used `parentId` + frame shapes with relative positions → Excalidraw uses `groupIds` array with absolute positions
- Colors: tldraw used named colors (`"light-blue"`) → Excalidraw uses hex (`"#a5d8ff"`)

All 71 tests pass after migration. See `docs/issues/` for archived tldraw v4 documentation.

### L1/L2 Layered Transform Architecture (2025-02-08)

**Reason**: Hardcoded post-processing for elbowed arrow routing in `generate-architecture.ts` was diagram-specific and not reusable. Needed a composable rule system for better visualization across all diagrams.

**Architecture**:
- **L1 (Semantic Transform)**: Pure CSN → Excalidraw element conversion. Preserves semantic data faithfully. 1:1 mapping of types, colors, shapes, bindings. Output is valid, viewable Excalidraw.
- **L2 (Representation Rules)**: Composable post-processing rules for human-readable, interactable design. Applied automatically via `RepresentationRule` functions.

**L2 Rules implemented**:
1. `elbowRouting` - Detects cross-group arrows, routes through gap corridors with orthogonal waypoints. Includes integrated endpoint separation.
2. `elbowLabels` - Repositions text labels on longest segment of elbowed arrows.
3. `endpointSeparation` - (deprecated, integrated into `elbowRouting`) Spreads arrows sharing same node edge.

**Key algorithms**:
- **Gap corridor detection**: Finds horizontal gaps (stacked groups) and vertical gaps (side-by-side groups) between group bounding boxes. `MIN_GAP=10px`.
- **Approach determination**: Corridor axis determines routing direction. Horizontal corridor → vertical routing, vertical corridor → horizontal routing.
- **Waypoint building**: Constructs orthogonal paths (4 points): exit source edge → corridor → enter target edge.
- **Endpoint separation**: When multiple arrows share a node edge, spreads fixedPoints from 0.2 to 0.8. Must run BEFORE waypoint building.
- **Corridor offset**: Parallel arrows in same corridor spread evenly across corridor width (70% of half-width for margin).

**Impact**: `generate-architecture.ts` simplified from 308 to 156 lines (49% reduction). All post-processing moved to reusable rules. Any CSN document with groups now benefits automatically. All 98 tests pass.
