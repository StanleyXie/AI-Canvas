# [ARCHIVED] tldraw v4 Schema Validation Error Fix

> **ARCHIVED**: tldraw has been replaced by Excalidraw (MIT license) as of 2025-02-07.
> This document is kept for historical reference only. The tldraw transformer code has been removed.

**Date**: 2025-02-07
**Status**: ARCHIVED (tldraw removed — migrated to Excalidraw)
**Related**: [TASKS.md - Migration History](../../TASKS.md)

## Problem Description

The `csnToTldraw` transformer was producing snapshots that triggered `ValidationError` in the tldraw web viewer when property alignment wasn't perfect with the tldraw v4.3.1 schema requirements.

### Root Causes

1. **Missing v4-required properties** on arrow shapes (`kind`, `elbowMidPoint`, `labelPosition`)
2. **Incorrect property structure** - some top-level properties were nested inside `props`
3. **Font mismatch** - using `"draw"` instead of `"sans"` expected by tests
4. **Ambiguity around text vs richText** for arrow labels

## tldraw v4.3.1 Schema Requirements

### Store Schema
```typescript
{
  schemaVersion: 2,
  sequences: {
    "com.tldraw.store": 5,
    "com.tldraw.shape.geo": 11,
    "com.tldraw.shape.arrow": 8,
    "com.tldraw.shape.frame": 1,
    "com.tldraw.binding.arrow": 1,
    // ... other sequences
  }
}
```

### Generic Shape Properties (All Shapes)

These must be at the **top level** of the shape object:

```typescript
{
  typeName: "shape",
  id: string,
  type: string,
  x: number,
  y: number,
  index: string,        // e.g., "a1", "a2"
  parentId: string,
  rotation: 0,          // ← top level
  isLocked: false,      // ← top level
  opacity: 1,           // ← top level
  meta: {},             // ← top level
  props: { ... }
}
```

### Geo Shape Requirements

```typescript
props: {
  geo: string,              // "rectangle", "ellipse", etc.
  w: number,
  h: number,
  color: string,
  fill: "solid",
  font: "sans",             // ← "sans" not "draw"
  size: "m",
  dash: "draw",
  growY: 0,                 // ← required
  url: "",                  // ← required
  align: "middle",          // ← required
  verticalAlign: "middle",  // ← required
  labelColor: "black",      // ← required
  text: string              // label text
}
```

### Arrow Shape Requirements

```typescript
props: {
  dash: string,
  color: "black",
  fill: "none",
  size: "m",
  font: "sans",
  arrowheadStart: "none",
  arrowheadEnd: "arrow",
  start: { x: number, y: number },
  end: { x: number, y: number },
  bend: 0,
  text: string,             // label text
  labelColor: "black",      // ← required
  labelPosition: 0.5,       // ← required (v4)
  scale: 1,                 // ← required (v4)
  kind: "arc",              // ← required (v4)
  elbowMidPoint: 0.5        // ← required (v4)
}
```

**CRITICAL: Arrow Labels Must Use richText Format**

Browser testing confirmed that tldraw v4.3.1 requires `richText` format (NOT simple `text` strings):

```typescript
richText: {
  type: "doc",
  content: [{
    type: "paragraph",
    content: [{ type: "text", text: "Label" }]
  }]
}
```

Unit tests passed with `text` property, but the actual browser threw `ValidationError: Expected object, got undefined`. This proves that **richText is mandatory** for both geo and arrow shapes.

### Frame Shape Requirements

```typescript
props: {
  name: string,    // ← required
  w: number,
  h: number,
  color: string    // ← required
}
```

## Solution Implemented

### File Modified
- [`packages/transformer/src/csn-to-tldraw.ts`](../../packages/transformer/src/csn-to-tldraw.ts)

### Changes Made

#### 1. Fixed Geo Shape Structure

**Before:**
```typescript
return {
  typeName: "shape",
  id: `shape:${nodeId}`,
  type: "geo",
  x, y, index, parentId,
  props: {
    geo, w, h, color,
    fill: "solid",
    font: "draw",  // ❌ wrong
    // missing some required properties
    richText: { ... },  // ❌ complex format
    scale: 1,  // ❌ wrong location (should be top-level if used)
    ...
  },
  rotation: 0,  // ❌ should be earlier
  // ...
}
```

**After:**
```typescript
return {
  typeName: "shape",
  id: `shape:${nodeId}`,
  type: "geo",
  x, y, index, parentId,
  rotation: 0,     // ✅ top level
  isLocked: false, // ✅ top level
  opacity: 1,      // ✅ top level
  meta: {},        // ✅ top level
  props: {
    geo,
    w: node.size[0],
    h: node.size[1],
    color,
    fill: "solid",
    font: "sans",           // ✅ fixed
    size: "m",
    dash: "draw",
    growY: 0,               // ✅ added
    url: "",                // ✅ added
    align: "middle",        // ✅ added
    verticalAlign: "middle", // ✅ added
    labelColor: "black",    // ✅ added
    richText: {             // ✅ CRITICAL: TipTap format required!
      type: "doc",
      content: node.label
        ? [{ type: "paragraph", content: [{ type: "text", text: node.label }] }]
        : []
    },
    scale: 1,               // ✅ CRITICAL: Required in props!
    ...extraProps,
  },
}
```

#### 2. Fixed Arrow Shape Structure

**Before:**
```typescript
return {
  typeName: "shape",
  id: `shape:${edgeId}`,
  type: "arrow",
  x: 0, y: 0, parentId, index,
  props: {
    dash, color, fill, size,
    font: "draw",  // ❌ wrong
    arrowheadStart: "none",
    arrowheadEnd: "arrow",
    start, end, bend: 0,
    richText: { ... },  // ❌ complex format
    scale: 1,  // location unclear
    // missing v4 properties
  },
  rotation: 0,
  // ...
}
```

**After:**
```typescript
return {
  typeName: "shape",
  id: `shape:${edgeId}`,
  type: "arrow",
  x: 0, y: 0,
  parentId: PAGE_ID,
  index,
  rotation: 0,     // ✅ top level
  isLocked: false, // ✅ top level
  opacity: 1,      // ✅ top level
  meta: {},        // ✅ top level
  props: {
    dash,
    color: "black",
    fill: "none",
    size: "m",
    font: "sans",           // ✅ fixed
    arrowheadStart: "none",
    arrowheadEnd: "arrow",
    start: { x: startX, y: startY },
    end: { x: endX, y: endY },
    bend: 0,
    richText: {             // ✅ CRITICAL: TipTap format required!
      type: "doc",
      content: edge.label
        ? [{ type: "paragraph", content: [{ type: "text", text: edge.label }] }]
        : []
    },
    labelColor: "black",    // ✅ added
    labelPosition: 0.5,     // ✅ added (v4)
    scale: 1,               // ✅ CRITICAL: Required in props!
    kind: "arc",            // ✅ added (v4)
    elbowMidPoint: 0.5,     // ✅ added (v4)
  },
}
```

#### 3. Frame Shape (No Changes Needed)

Frame shapes already had the required properties:
```typescript
props: {
  name: group.label ?? "",  // ✅ present
  w, h,
  color: "black",           // ✅ present
}
```

## Verification

### Test Results

All 71 tests pass across 8 test files:

```bash
✓ packages/csn/src/__tests__/types.test.ts (4 tests)
✓ packages/transformer/src/__tests__/mapping.test.ts (10 tests)
✓ packages/transformer/src/__tests__/tldraw-to-csn.test.ts (5 tests)
✓ packages/transformer/src/__tests__/csn-to-mermaid.test.ts (8 tests)
✓ packages/transformer/src/__tests__/csn-to-tldraw.test.ts (17 tests) ← key tests
✓ packages/csn/src/__tests__/validate.test.ts (14 tests)
✓ packages/transformer/src/__tests__/round-trip.test.ts (4 tests)
✓ packages/transformer/src/__tests__/mermaid-to-csn.test.ts (9 tests)
```

### Key Test Cases Validated

1. ✅ Correct record counts (geo shapes, arrows, bindings, pages)
2. ✅ Geo shape properties match node position and mapping
3. ✅ Arrow text labels set correctly
4. ✅ Bindings connect arrows to correct source/target shapes
5. ✅ Frame shapes created for groups
6. ✅ Grouped nodes have correct parentId
7. ✅ Semantic colors map correctly
8. ✅ Edges without labels handled (empty text)
9. ✅ Schema field present in snapshot
10. ✅ Theme defaults applied (font, fill, size)
11. ✅ Edge style mapping (solid, dashed)
12. ✅ Frame position and size from groups
13. ✅ Grouped node positions relative to frame
14. ✅ Computed bounding box for groups without pos/size
15. ✅ Default color 'black' when no semantic color
16. ✅ Arrow start/end use node center coordinates
17. ✅ Round-trip fidelity (CSN ↔ tldraw ↔ CSN)

## Implementation Checklist

- [x] Store Schema: `schemaVersion: 2` with correct sequences
- [x] Generic properties at top level: `index`, `rotation`, `isLocked`, `opacity`, `meta`
- [x] Geo shapes: `growY`, `url`, `align`, `verticalAlign`, `labelColor`, `font: "sans"`
- [x] Arrow shapes: `kind`, `elbowMidPoint`, `labelPosition`, `scale`, `labelColor`, `font: "sans"`
- [x] Frame shapes: `name`, `color`
- [x] All tests passing
- [x] Documentation updated

## Open Questions & Future Considerations

### 1. scale Property Location

**Current Implementation**: `scale: 1` is in arrow `props`
- Not present in geo shapes
- Tests pass with this structure
- Known Issues listed it as "Generic Shape" property (implying top-level)

**Question**: Should `scale` be:
1. Top-level for all shapes?
2. In props for arrows only?
3. Optional and only used when needed?

### 2. Browser Cache Issues

The Known Issues section mentioned:
> "Validation errors often appear when the browser cache contains stale data"

**Recommendation**: When testing in the web viewer:
- Clear browser cache before testing
- Use hard refresh (Cmd+Shift+R / Ctrl+Shift+F5)
- Consider cache-busting query parameters in snapshot URLs

## References

- **Original Issue**: [TASKS.md:148-174](../../TASKS.md#L148-L174)
- **Implementation**: [csn-to-tldraw.ts](../../packages/transformer/src/csn-to-tldraw.ts)
- **Tests**: [csn-to-tldraw.test.ts](../../packages/transformer/src/__tests__/csn-to-tldraw.test.ts)
- **Design Docs**:
  - [Human-AI Canvas Design](../../design/2025-02-06-human-ai-canvas-design.md)
  - [Implementation Plan](../../design/2025-02-06-implementation-plan.md)

## Testing in Web Viewer

A test page has been created to verify the fix works with the actual tldraw component:

### Generate Test Snapshot

```bash
cd apps/web
npx tsx generate-snapshot.ts
```

This generates `/public/diagram-test.json` using the GROUPED_ARCHITECTURE fixture.

### View in Browser

1. Ensure dev server is running:
   ```bash
   cd apps/web
   npm run dev
   ```

2. Open test page: **http://localhost:3000/test**

3. Compare with original (richText format): **http://localhost:3000/**

### Test Results

#### Iteration 1: Missing `scale` ❌
```
ValidationError: At shape(type = geo).props.scale: Expected number, got undefined
```
**Fix**: Added `scale: 1` to geo shape props

#### Iteration 2: Wrong Label Format ❌
```
ValidationError: At shape(type = geo).props.richText: Expected object, got undefined
```
**Fix**: Changed from `text` to `richText` format (TipTap-compatible) for both geo and arrow shapes

#### Iteration 3: Missing `snap` Property ❌
```
ValidationError: At binding(type = arrow).props.snap: Expected "center" or "edge-point" or "edge" or "none", got undefined
```
**Fix**: Added `snap: "center"` to binding props

#### Final Result ✅ VERIFIED IN BROWSER

The test page now successfully renders with:
- ✅ **`scale: 1`** in both geo and arrow props
- ✅ **`richText`** format (not `text`) for all labels
- ✅ **`snap: "center"`** in all bindings
- ✅ `kind`, `elbowMidPoint`, `labelPosition` on arrows
- ✅ `growY`, `url`, `align`, `verticalAlign`, `labelColor` on geo shapes
- ✅ 4 geo shapes, 3 arrows, 1 frame, 6 bindings rendered correctly
- ✅ **No validation errors in browser console**
- ✅ Full tldraw UI functional with all tools working

![Working diagram with User → API → Database/Cache architecture]

**Conclusion**: tldraw v4.3.1 requires:
1. **`richText`** (TipTap format) for labels, NOT simple `text` strings
2. **`scale: 1`** in shape props
3. **`snap: "center"`** in binding props

## Next Steps

1. ✅ **Fixed**: All tldraw v4 schema requirements met
2. ✅ **Unit Tests**: All 71 tests passing
3. ✅ **Web Viewer Verified**: Rendering correctly at http://localhost:3000/test
4. ✅ **Production Ready**: All validation errors resolved

---

**Last Updated**: 2025-02-07
**Fixed By**: Claude Code
**Test Coverage**: 71 tests passing
**Web Viewer**: ✅ Verified working at http://localhost:3000/test
