# Human-AI Canvas

Interactive canvas for real-time human-AI collaboration on diagrams. Built with **CSN (Canvas Semantic Notation)**, a ~20 token/node intermediate format bridging AI-friendly Mermaid (~5 tok/node) and human-friendly Excalidraw (~100 tok/node).

## Quick Start

```bash
# Install dependencies
pnpm install

# Run tests
pnpm test

# Start web viewer
pnpm run dev

# Open http://localhost:3000
```

## Architecture

### CSN Pipeline

```
Mermaid          CSN               Excalidraw
(~5 tok/node) ←→ (~20 tok/node) ←L1+L2→ (~100 tok/node)
AI-friendly      Intermediate        Human-friendly
```

### L1/L2 Layered Transform

**L1 (Semantic Transform)**: Pure CSN → Excalidraw element conversion
- 1:1 mapping of types, colors, shapes, bindings
- Edge-to-edge arrow clipping
- Group backgrounds, fractional indexing
- Output is valid, viewable Excalidraw

**L2 (Representation Rules)**: Composable post-processing
- `elbowRouting` - Cross-group arrows route through gap corridors
- `elbowLabels` - Reposition labels on elbowed arrow segments
- Applied automatically or customized via `csnToExcalidraw(doc, { rules: [...] })`

See [`packages/transformer/README.md`](packages/transformer/README.md) for details.

## Project Structure

```
canvas/
├── packages/
│   ├── csn/                     # @canvas/csn - Types, validation, fixtures
│   │   ├── src/types.ts         # CSN type system
│   │   ├── src/validate.ts      # Schema + semantic validation
│   │   └── src/fixtures.ts      # Test data
│   ├── transformer/             # @canvas/transformer - Format converters
│   │   ├── src/
│   │   │   ├── mermaid-to-csn.ts        # Mermaid parser
│   │   │   ├── csn-to-excalidraw.ts     # L1 transform
│   │   │   ├── excalidraw-to-csn.ts     # Reverse transform
│   │   │   ├── csn-to-mermaid.ts        # CSN serializer
│   │   │   ├── geometry.ts              # Spatial utilities
│   │   │   └── rules/                   # L2 rules
│   │   │       ├── elbow-routing.ts     # Cross-group routing
│   │   │       ├── elbow-labels.ts      # Label positioning
│   │   │       └── index.ts             # Rule system
│   │   └── README.md            # Transformer docs
│   └── shared/                  # @canvas/shared - Common utilities
├── apps/
│   └── web/                     # Next.js web viewer
│       ├── src/
│       │   ├── app/             # Pages (/, /architecture, /demo)
│       │   └── components/      # ExcalidrawCanvas
│       ├── generate-architecture.ts  # Architecture diagram generator
│       └── README.md            # Web app docs
├── design/                      # Design docs
│   ├── 2025-02-06-human-ai-canvas-design.md
│   ├── 2025-02-06-implementation-plan.md
│   └── CLAUDE.md                # Claude Code guidance
├── TASKS.md                     # Project status
└── CHANGELOG.md                 # Version history
```

## Packages

### [@canvas/csn](packages/csn/)

CSN type system with validation and fixtures.

```typescript
import { createDocument, validateCSN } from '@canvas/csn';

const doc = createDocument({
  nodes: {
    a: { label: "Start", shape: "rectangle", pos: [0, 0], size: [100, 50] },
    b: { label: "End", shape: "rounded", pos: [200, 0], size: [100, 50] },
  },
  edges: {
    e1: { from: "a", to: "b", style: "solid" },
  },
});

const result = validateCSN(doc);
if (!result.valid) {
  console.error(result.errors);
}
```

**Exports**: Types (`CSNDocument`, `CSNNode`, `CSNEdge`, `CSNGroup`), validation, fixtures.

### [@canvas/transformer](packages/transformer/)

Format conversion pipeline with L1/L2 transform.

```typescript
import { mermaidToCSN, csnToExcalidraw, csnToMermaid } from '@canvas/transformer';

// Mermaid → CSN
const mermaid = `graph LR\n  A[Start] --> B[End]`;
const csn = mermaidToCSN(mermaid);

// CSN → Excalidraw (with L2 rules)
const snapshot = csnToExcalidraw(csn);

// CSN → Mermaid
const mermaidOut = csnToMermaid(csn);

// Custom L2 pipeline
const L1only = csnToExcalidraw(csn, { rules: [] });
const customRules = csnToExcalidraw(csn, { rules: [elbowRouting] });
```

**Exports**: Converters, layout, geometry, L2 rules, mapping tables.

### [apps/web](apps/web/)

Next.js web viewer with Excalidraw integration.

**Routes**:
- `/` - Home with interactive canvas
- `/architecture` - Project architecture diagram (auto-generated)
- `/demo` - Demo diagrams (3-node, diamond flow, grouped architecture)

**Generate diagrams**:
```bash
cd apps/web
npx tsx generate-architecture.ts
```

## Testing

```bash
# All tests (98 total)
pnpm test

# By package
pnpm --filter @canvas/csn test        # 18 tests
pnpm --filter @canvas/transformer test # 80 tests

# By category
pnpm test mapping                # Shape/color/style mappings (10)
pnpm test mermaid-to-csn        # Mermaid parser (9)
pnpm test csn-to-excalidraw     # L1 transform (16)
pnpm test excalidraw-to-csn     # Reverse transform (6)
pnpm test csn-to-mermaid        # CSN serializer (8)
pnpm test round-trip            # Pipeline fidelity (4)
pnpm test geometry              # Spatial utilities (16)
pnpm test rules                 # L2 rules (11)
```

## Key Features

### Cross-Group Elbowed Routing

Arrows crossing group boundaries automatically route through gap corridors with orthogonal waypoints.

**Algorithm**:
1. Detect cross-group arrows (source and target in different groups)
2. Find gap corridors (horizontal = stacked, vertical = side-by-side)
3. Determine approach from corridor axis
4. Spread endpoints when arrows share edges (0.2-0.8)
5. Build 4-point orthogonal paths

**Example** (Frontend→Core groups):
```typescript
// Before: Straight line crossing group backgrounds
// After: Down→Right→Down through horizontal gap at y=235
{
  id: "e13",
  elbowed: true,
  points: [[0,0],[0,85],[385,85],[385,250]],
  startBinding: { elementId: "Canvas", fixedPoint: [0.5, 1] },
  endBinding: { elementId: "CSN", fixedPoint: [0.5, 0] },
}
```

### Format Fidelity

**Round-trip preservation**:
- Mermaid → CSN → Mermaid: 100% (node labels, shapes, edge styles)
- CSN → Excalidraw → CSN: ~95% (positions, sizes, colors, groups)
- Loss: Excalidraw visual details (roughness, font size, arrow curvature)

**CSN advantages**:
- 4× more compact than Excalidraw (~20 vs ~100 tokens/node)
- Semantic color names (`"blue"` vs `"#339af0"`)
- Explicit grouping (`groups: { frontend: { contains: [...] } }`)
- Layout-independent (positions can be recomputed)

## Development

### Tech Stack

- **Language**: TypeScript 5.9 (ESM, `"module": "nodenext"`)
- **Build**: Turbo monorepo, pnpm workspaces
- **Test**: Vitest 4.0
- **Web**: Next.js 16 (App Router)
- **Canvas**: Excalidraw 0.18 (MIT license)

### Scripts

```bash
pnpm install          # Install dependencies
pnpm test             # Run all tests
pnpm run dev          # Start web viewer (http://localhost:3000)
pnpm run build        # Build all packages
pnpm run lint         # ESLint
pnpm run format       # Prettier
```

### Adding L2 Rules

```typescript
import type { RepresentationRule } from '@canvas/transformer';

// Define rule
export const myRule: RepresentationRule = (snapshot, ctx) => {
  // Access precomputed data
  const { doc, nodeToGroup, groupBounds, gapCorridors } = ctx;

  // Transform elements
  const newElements = snapshot.elements.map(el => {
    // ... modify elements ...
    return el;
  });

  return { ...snapshot, elements: newElements };
};

// Use rule
import { csnToExcalidraw, DEFAULT_RULES } from '@canvas/transformer';

const snapshot = csnToExcalidraw(csn, {
  rules: [...DEFAULT_RULES, myRule],
});
```

See [`packages/transformer/src/rules/`](packages/transformer/src/rules/) for examples.

## Roadmap

- [x] CSN type system and validation
- [x] Mermaid ↔ CSN converters
- [x] CSN ↔ Excalidraw converters with L1/L2 architecture
- [x] Web viewer with Excalidraw
- [x] Cross-group elbowed routing
- [ ] Agent adapter layer (`@canvas/agent`)
- [ ] MCP server (`@canvas/mcp-server`)
- [ ] Real-time collaboration (Event Bus + MCP)
- [ ] CADS version control
- [ ] VIST for large diagrams (>50 nodes)

See [`TASKS.md`](TASKS.md) for detailed status.

## Documentation

- **Design**: [`design/2025-02-06-human-ai-canvas-design.md`](design/2025-02-06-human-ai-canvas-design.md)
- **Plan**: [`design/2025-02-06-implementation-plan.md`](design/2025-02-06-implementation-plan.md)
- **Research**: [`design/research-report.md`](design/research-report.md)
- **Transformer**: [`packages/transformer/README.md`](packages/transformer/README.md)
- **Web App**: [`apps/web/README.md`](apps/web/README.md)
- **Changelog**: [`CHANGELOG.md`](CHANGELOG.md)
- **Tasks**: [`TASKS.md`](TASKS.md)

## Migration History

### Excalidraw (2025-02-07)

Replaced tldraw v4 (proprietary license) with Excalidraw 0.18 (MIT). All 71 tests migrated successfully.

**Key format differences**:
- Text labels: Separate bound elements (was: embedded `richText`)
- Bindings: Arrow properties (was: separate records)
- Groups: `groupIds` with absolute positions (was: `parentId` with relative)
- Colors: Hex values (was: named colors)

### L1/L2 Architecture (2025-02-08)

Separated CSN → Excalidraw into layered transform. Simplified `generate-architecture.ts` from 308 to 156 lines (49% reduction). All post-processing now reusable via L2 rules. Tests increased from 71 to 98.

**Added**:
- L2 rule system (`RepresentationRule`, `RuleContext`, `applyRules`)
- Cross-group elbowed routing through gap corridors
- Endpoint separation at shared edges
- Label repositioning on elbowed arrows
- Geometry utilities (16 new tests)

## License

MIT

## Contributors

Stanley Xie ([@stanleyxie](https://github.com/stanleyxie))
