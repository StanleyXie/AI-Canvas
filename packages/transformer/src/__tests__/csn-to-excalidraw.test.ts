import { describe, it, expect } from "vitest";
import { csnToExcalidraw } from "../csn-to-excalidraw";
import type { ExcalidrawElement } from "../csn-to-excalidraw";
import {
  SIMPLE_3_NODE,
  DIAMOND_FLOW,
  GROUPED_ARCHITECTURE,
  createDocument,
} from "@canvas/csn";

const SHAPE_TYPES = new Set(["rectangle", "diamond", "ellipse"]);

function findEl(elements: ExcalidrawElement[], id: string) {
  return elements.find((e) => e.id === id);
}

function findTextFor(elements: ExcalidrawElement[], containerId: string) {
  return elements.find(
    (e) => e.type === "text" && e["containerId"] === containerId,
  );
}

describe("csnToExcalidraw", () => {
  // -----------------------------------------------------------------------
  // 1. SIMPLE_3_NODE: correct element counts
  // -----------------------------------------------------------------------
  it("should convert SIMPLE_3_NODE with 3 shapes, 2 arrows, and text labels", () => {
    const snapshot = csnToExcalidraw(SIMPLE_3_NODE);
    const elements = snapshot.elements;

    const shapes = elements.filter((e) => SHAPE_TYPES.has(e.type));
    const arrows = elements.filter((e) => e.type === "arrow");
    const texts = elements.filter((e) => e.type === "text");

    expect(shapes).toHaveLength(3);
    expect(arrows).toHaveLength(2);
    // 3 node labels + 2 edge labels = 5 texts
    expect(texts).toHaveLength(5);

    // Excalidraw format
    expect(snapshot.type).toBe("excalidraw");
    expect(snapshot.version).toBe(2);
  });

  // -----------------------------------------------------------------------
  // 2. Shape properties match node pos and mapping
  // -----------------------------------------------------------------------
  it("should generate shape properties that match node pos and CSN_SHAPE_TO_EXCALIDRAW mapping", () => {
    const snapshot = csnToExcalidraw(SIMPLE_3_NODE);
    const elements = snapshot.elements;

    // "user" node: rectangle at pos [50, 70], size [120, 60]
    const userEl = findEl(elements, "user");
    expect(userEl).toBeDefined();
    expect(userEl!.type).toBe("rectangle");
    expect(userEl!.x).toBe(50);
    expect(userEl!.y).toBe(70);
    expect(userEl!.width).toBe(120);
    expect(userEl!.height).toBe(60);
    expect(userEl!.roundness).toBeNull(); // sharp corners

    // "api" node: rounded → rectangle with roundness
    const apiEl = findEl(elements, "api");
    expect(apiEl!.type).toBe("rectangle");
    expect(apiEl!.roundness).toEqual({ type: 3 }); // rounded corners

    // "db" node: cylinder → rectangle (no native cylinder)
    const dbEl = findEl(elements, "db");
    expect(dbEl!.type).toBe("rectangle");
  });

  // -----------------------------------------------------------------------
  // 3. Text elements for node labels
  // -----------------------------------------------------------------------
  it("should create separate text elements for node labels with containerId", () => {
    const snapshot = csnToExcalidraw(SIMPLE_3_NODE);
    const elements = snapshot.elements;

    const userText = findTextFor(elements, "user");
    expect(userText).toBeDefined();
    expect(userText!["text"]).toBe("User");
    expect(userText!["containerId"]).toBe("user");

    const apiText = findTextFor(elements, "api");
    expect(apiText!["text"]).toBe("API Gateway");

    const dbText = findTextFor(elements, "db");
    expect(dbText!["text"]).toBe("Database");
  });

  // -----------------------------------------------------------------------
  // 4. Arrow elements with inline bindings
  // -----------------------------------------------------------------------
  it("should create arrow elements with startBinding and endBinding", () => {
    const snapshot = csnToExcalidraw(SIMPLE_3_NODE);
    const elements = snapshot.elements;

    // e1: user → api
    const e1 = findEl(elements, "e1");
    expect(e1).toBeDefined();
    expect(e1!.type).toBe("arrow");
    const e1Start = e1!["startBinding"] as any;
    const e1End = e1!["endBinding"] as any;
    expect(e1Start.elementId).toBe("user");
    expect(e1End.elementId).toBe("api");

    // e2: api → db
    const e2 = findEl(elements, "e2");
    const e2Start = e2!["startBinding"] as any;
    const e2End = e2!["endBinding"] as any;
    expect(e2Start.elementId).toBe("api");
    expect(e2End.elementId).toBe("db");
  });

  // -----------------------------------------------------------------------
  // 5. Arrow labels as separate text elements
  // -----------------------------------------------------------------------
  it("should create text elements for edge labels", () => {
    const snapshot = csnToExcalidraw(SIMPLE_3_NODE);
    const elements = snapshot.elements;

    const e1Text = findTextFor(elements, "e1");
    expect(e1Text).toBeDefined();
    expect(e1Text!["text"]).toBe("REST");

    const e2Text = findTextFor(elements, "e2");
    expect(e2Text!["text"]).toBe("query");
  });

  // -----------------------------------------------------------------------
  // 6. GROUPED_ARCHITECTURE: group background + label
  // -----------------------------------------------------------------------
  it("should create a group background with label for GROUPED_ARCHITECTURE", () => {
    const snapshot = csnToExcalidraw(GROUPED_ARCHITECTURE);
    const elements = snapshot.elements;

    const bgRect = findEl(elements, "group_bg_backend");
    expect(bgRect).toBeDefined();
    expect(bgRect!.type).toBe("rectangle");
    expect(bgRect!.groupIds).toContain("backend");

    const labelText = findEl(elements, "group_label_backend");
    expect(labelText).toBeDefined();
    expect(labelText!["text"]).toBe("Backend Services");
  });

  // -----------------------------------------------------------------------
  // 7. Grouped nodes have groupIds (not parentId)
  // -----------------------------------------------------------------------
  it("should set groupIds on grouped nodes", () => {
    const snapshot = csnToExcalidraw(GROUPED_ARCHITECTURE);
    const elements = snapshot.elements;

    // api, db, cache are in the "backend" group
    const apiEl = findEl(elements, "api");
    expect(apiEl!.groupIds).toContain("backend");

    const dbEl = findEl(elements, "db");
    expect(dbEl!.groupIds).toContain("backend");

    const cacheEl = findEl(elements, "cache");
    expect(cacheEl!.groupIds).toContain("backend");

    // "user" is not grouped — empty groupIds
    const userEl = findEl(elements, "user");
    expect(userEl!.groupIds).toHaveLength(0);
  });

  // -----------------------------------------------------------------------
  // 8. Grouped node positions are ABSOLUTE (not relative)
  // -----------------------------------------------------------------------
  it("should keep grouped node positions absolute", () => {
    const snapshot = csnToExcalidraw(GROUPED_ARCHITECTURE);
    const elements = snapshot.elements;

    // api pos should be [280, 60] (absolute), NOT relative to frame
    const apiEl = findEl(elements, "api");
    expect(apiEl!.x).toBe(280);
    expect(apiEl!.y).toBe(60);
  });

  // -----------------------------------------------------------------------
  // 9. Semantic colors map to hex
  // -----------------------------------------------------------------------
  it("should map CSN semantic colors to Excalidraw hex colors", () => {
    const snapshot = csnToExcalidraw(SIMPLE_3_NODE);
    const elements = snapshot.elements;

    // user: blue → #a5d8ff background, #1971c2 stroke
    const userEl = findEl(elements, "user");
    expect(userEl!.backgroundColor).toBe("#a5d8ff");
    expect(userEl!.strokeColor).toBe("#1971c2");

    // api: green → #b2f2bb background, #2f9e44 stroke
    const apiEl = findEl(elements, "api");
    expect(apiEl!.backgroundColor).toBe("#b2f2bb");
    expect(apiEl!.strokeColor).toBe("#2f9e44");

    // db: orange → #ffd8a8 background, #e8590c stroke
    const dbEl = findEl(elements, "db");
    expect(dbEl!.backgroundColor).toBe("#ffd8a8");
    expect(dbEl!.strokeColor).toBe("#e8590c");
  });

  // -----------------------------------------------------------------------
  // 10. Edges without labels
  // -----------------------------------------------------------------------
  it("should handle edges without labels (no extra text element)", () => {
    const snapshot = csnToExcalidraw(DIAMOND_FLOW);
    const elements = snapshot.elements;

    // e1 in DIAMOND_FLOW has no label
    const e1Text = findTextFor(elements, "e1");
    expect(e1Text).toBeUndefined();
  });

  // -----------------------------------------------------------------------
  // 11. Document with no edges
  // -----------------------------------------------------------------------
  it("should handle a document with no edges", () => {
    const doc = createDocument({
      nodes: {
        solo: {
          label: "Solo Node",
          shape: "ellipse",
          pos: [100, 100],
          size: [80, 80],
        },
      },
    });

    const snapshot = csnToExcalidraw(doc);
    const elements = snapshot.elements;

    const shapes = elements.filter((e) => SHAPE_TYPES.has(e.type));
    const arrows = elements.filter((e) => e.type === "arrow");

    expect(shapes).toHaveLength(1);
    expect(arrows).toHaveLength(0);

    const soloEl = findEl(elements, "solo");
    expect(soloEl!.type).toBe("ellipse");
  });

  // -----------------------------------------------------------------------
  // 12. Edge style mapping
  // -----------------------------------------------------------------------
  it("should map CSN edge styles to Excalidraw strokeStyle", () => {
    const snapshot = csnToExcalidraw(DIAMOND_FLOW);
    const elements = snapshot.elements;

    // e4 is dashed
    const e4 = findEl(elements, "e4");
    expect(e4!.strokeStyle).toBe("dashed");

    // e1 is solid
    const e1 = findEl(elements, "e1");
    expect(e1!.strokeStyle).toBe("solid");
  });

  // -----------------------------------------------------------------------
  // 13. Node without semantic color gets default stroke
  // -----------------------------------------------------------------------
  it("should use default colors when node has no semantic color", () => {
    const doc = createDocument({
      nodes: {
        plain: {
          label: "Plain",
          shape: "rectangle",
          pos: [0, 0],
          size: [100, 50],
        },
      },
    });

    const snapshot = csnToExcalidraw(doc);
    const plainEl = findEl(snapshot.elements, "plain");
    expect(plainEl!.backgroundColor).toBe("transparent");
    expect(plainEl!.strokeColor).toBe("#1e1e1e");
  });

  // -----------------------------------------------------------------------
  // 14. Arrow start/end use node edge coordinates (not centers)
  // -----------------------------------------------------------------------
  it("should set arrow position to source node edge", () => {
    const snapshot = csnToExcalidraw(SIMPLE_3_NODE);
    const elements = snapshot.elements;

    // e1: user (pos [50,70], size [120,60]) → api (pos [250,70], size [140,60])
    // user center: [110, 100], api center: [320, 100]
    // Line is horizontal (same y), so exit is at user right edge: x=50+120=170, y=100
    // Entry is at api left edge: x=250, y=100
    const e1 = findEl(elements, "e1");
    expect(e1!.x).toBe(170);  // user right edge
    expect(e1!.y).toBe(100);

    // points[1] should be delta to api left edge [250, 100]
    const points = e1!["points"] as number[][];
    expect(points[1][0]).toBe(80);  // 250 - 170
    expect(points[1][1]).toBe(0);   // 100 - 100
  });

  // -----------------------------------------------------------------------
  // 15. Shapes track bound elements
  // -----------------------------------------------------------------------
  it("should set boundElements on shapes that have text labels", () => {
    const snapshot = csnToExcalidraw(SIMPLE_3_NODE);
    const elements = snapshot.elements;

    // Shapes with labels should have boundElements referencing text AND connected arrows
    const apiEl = findEl(elements, "api");
    expect(apiEl!.boundElements).toEqual(
      expect.arrayContaining([
        { id: "api_label", type: "text" },
        { id: "e1", type: "arrow" },
        { id: "e2", type: "arrow" },
      ]),
    );

    // Arrows with labels should also have boundElements
    const e1 = findEl(elements, "e1");
    expect(e1!.type).toBe("arrow");
    expect((e1 as any).startBinding).toBeTruthy();
    expect(e1!.boundElements).toEqual([{ id: "e1_label", type: "text" }]);
  });

  // -----------------------------------------------------------------------
  // 16. Computed bounding box for groups without pos/size
  // -----------------------------------------------------------------------
  it("should compute group bounding box from children when group has no pos/size", () => {
    const doc = createDocument({
      nodes: {
        a: { label: "A", shape: "rectangle", pos: [100, 50], size: [80, 40] },
        b: { label: "B", shape: "rectangle", pos: [200, 100], size: [80, 40] },
      },
      groups: {
        g1: { label: "Group", contains: ["a", "b"] },
      },
    });

    const snapshot = csnToExcalidraw(doc);
    const bgRect = findEl(snapshot.elements, "group_bg_g1");

    // Bounding box: minX=100-30=70, minY=50-30=20
    // maxRight=280, maxBottom=140
    // size: [280-70+30, 140-20+30] = [240, 150]
    expect(bgRect!.x).toBe(70);
    expect(bgRect!.y).toBe(20);
    expect(bgRect!.width).toBe(240);
    expect(bgRect!.height).toBe(150);
  });
});
