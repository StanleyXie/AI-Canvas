# Canvas Web App

Next.js 16 web application for viewing and interacting with CSN diagrams using Excalidraw 0.18.

## Quick Start

```bash
# From repo root
pnpm install
pnpm run dev

# Or from this directory
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to view the canvas.

## Available Routes

- `/` - Home page with interactive Excalidraw canvas
- `/architecture` - Project architecture diagram (auto-generated)
- `/demo` - Demo diagrams (3-node, diamond flow, grouped architecture)

## Generating Diagrams

```bash
# Generate architecture diagram with L1+L2 transform
npx tsx generate-architecture.ts

# Output files:
# - public/diagram-architecture.json (Excalidraw snapshot)
# - public/architecture.csn.json (CSN source)
```

The generator uses the **L1/L2 layered transform**:
- **L1**: CSN → Excalidraw semantic conversion (shapes, colors, bindings)
- **L2**: Representation rules (elbowed routing, endpoint separation, label positioning)

Result: 5 elbowed cross-group arrows with automatic orthogonal routing through gap corridors.

## Architecture

```
apps/web/
├── src/
│   ├── app/
│   │   ├── page.tsx               # Home page
│   │   ├── architecture/page.tsx  # Architecture viewer
│   │   └── demo/page.tsx          # Demo diagrams
│   └── components/
│       └── ExcalidrawCanvas.tsx   # Excalidraw wrapper component
├── public/
│   ├── diagram-architecture.json  # Generated architecture snapshot
│   └── architecture.csn.json      # CSN source
├── generate-architecture.ts       # Architecture diagram generator
└── generate-snapshot.ts           # Demo snapshot generator
```

## Dependencies

- **Next.js 16** - React framework (App Router)
- **Excalidraw 0.18** - Canvas rendering engine (MIT license)
- **@canvas/transformer** - CSN ↔ Excalidraw conversion with L2 rules
- **@canvas/csn** - CSN types, validation, fixtures

## Testing

See `TESTING.md` for test guidelines and snapshot regeneration instructions.

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Excalidraw API](https://docs.excalidraw.com/)
- [Project Design Doc](../../design/2025-02-06-human-ai-canvas-design.md)
- [Implementation Plan](../../design/2025-02-06-implementation-plan.md)
