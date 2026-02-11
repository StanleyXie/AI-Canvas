# Testing the Excalidraw Web Viewer

## Generate Test Snapshot

```bash
cd apps/web
npx tsx generate-snapshot.ts
```

This creates `/public/diagram-test.json` with the GROUPED_ARCHITECTURE fixture using the Excalidraw transformer.

## Start Dev Server

```bash
cd apps/web
npm run dev
```

## View Results

1. **Main page**: http://localhost:3000/ — renders SIMPLE_3_NODE fixture
2. **Test page**: http://localhost:3000/test — renders GROUPED_ARCHITECTURE fixture

## What to Check

### Visual Check

Both pages should render without errors:
- Rectangle, diamond, and ellipse shapes
- Arrow elements with labels
- Group backgrounds (dashed rectangles with labels)
- Proper colors and positioning
- Dark theme applied

### Data Format

Excalidraw snapshots use this structure:

```json
{
  "type": "excalidraw",
  "version": 2,
  "elements": [
    { "id": "user", "type": "rectangle", "x": 50, "y": 70, ... },
    { "id": "user_label", "type": "text", "containerId": "user", "text": "User", ... },
    { "id": "e1", "type": "arrow", "startBinding": { "elementId": "user" }, ... }
  ],
  "appState": { "viewBackgroundColor": "#ffffff" }
}
```

Key differences from former tldraw format:
- Labels are **separate text elements** with `containerId` linking to parent
- Arrow bindings are **inline** on the arrow element (`startBinding`/`endBinding`)
- All positions are **absolute** (no relative positioning for grouped nodes)
- Groups use `groupIds` array, not `parentId`

## Regenerate Data Files

To regenerate both `diagram.json` and `diagram-test.json`:

```bash
# From project root
npx tsx test-pipeline.ts          # Generates architecture.excalidraw.json
cd apps/web && npx tsx generate-snapshot.ts  # Generates diagram-test.json
```
