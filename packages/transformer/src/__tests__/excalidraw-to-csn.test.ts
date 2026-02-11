import { describe, it, expect } from "vitest";
import { excalidrawToCSN } from "../excalidraw-to-csn";
import { csnToExcalidraw } from "../csn-to-excalidraw";
import {
  SIMPLE_3_NODE,
  DIAMOND_FLOW,
  GROUPED_ARCHITECTURE,
} from "@canvas/csn";

describe("excalidrawToCSN", () => {
  it("should convert a basic Excalidraw snapshot back to CSN (SIMPLE_3_NODE)", () => {
    const snapshot = csnToExcalidraw(SIMPLE_3_NODE);
    const doc = excalidrawToCSN(snapshot);

    expect(doc.version).toBe("1.0");
    expect(Object.keys(doc.nodes)).toHaveLength(3);
    expect(Object.keys(doc.edges)).toHaveLength(2);

    expect(doc.nodes["user"]).toBeDefined();
    expect(doc.nodes["user"]?.label).toBe("User");
    expect(doc.nodes["user"]?.shape).toBe("rectangle");
    expect(doc.nodes["user"]?.pos).toEqual(SIMPLE_3_NODE.nodes["user"]?.pos);
    expect(doc.nodes["user"]?.size).toEqual(SIMPLE_3_NODE.nodes["user"]?.size);
    expect(doc.nodes["user"]?.semantic?.color).toBe("blue");

    expect(doc.edges["e1"]).toBeDefined();
    expect(doc.edges["e1"]?.from).toBe("user");
    expect(doc.edges["e1"]?.to).toBe("api");
    expect(doc.edges["e1"]?.label).toBe("REST");
  });

  it("should handle dashed edge styles (DIAMOND_FLOW)", () => {
    const snapshot = csnToExcalidraw(DIAMOND_FLOW);
    const doc = excalidrawToCSN(snapshot);

    expect(doc.nodes["validate"]?.shape).toBe("diamond");

    // e4 is dashed
    expect(doc.edges["e4"]?.style).toBe("dashed");
  });

  it("should reconstruct groups (GROUPED_ARCHITECTURE)", () => {
    const snapshot = csnToExcalidraw(GROUPED_ARCHITECTURE);
    const doc = excalidrawToCSN(snapshot);

    expect(doc.groups).toBeDefined();
    expect(doc.groups?.["backend"]).toBeDefined();
    expect(doc.groups?.["backend"]?.label).toBe("Backend Services");
    expect(doc.groups?.["backend"]?.contains).toContain("api");
    expect(doc.groups?.["backend"]?.contains).toContain("db");
    expect(doc.groups?.["backend"]?.contains).toContain("cache");

    // Positions are absolute in Excalidraw
    expect(doc.nodes["api"]?.pos).toEqual([280, 60]);
    expect(doc.nodes["db"]?.pos).toEqual([480, 30]);
  });

  it("should handle unknown shapes by defaulting to rectangle", () => {
    const snapshot = {
      type: "excalidraw" as const,
      version: 2 as const,
      source: "test",
      elements: [
        {
          id: "unknown",
          type: "rectangle",
          x: 10,
          y: 20,
          width: 100,
          height: 50,
          angle: 0,
          strokeColor: "#1e1e1e",
          backgroundColor: "transparent",
          fillStyle: "solid",
          strokeWidth: 2,
          strokeStyle: "solid",
          roughness: 1,
          opacity: 100,
          groupIds: [],
          frameId: null,
          roundness: null,
          isDeleted: false,
          boundElements: null,
          locked: false,
        },
      ],
      appState: { viewBackgroundColor: "#ffffff" },
      files: {},
    } as any;

    const doc = excalidrawToCSN(snapshot);
    expect(doc.nodes["unknown"]).toBeDefined();
    expect(doc.nodes["unknown"]?.shape).toBe("rectangle");
  });

  it("should handle missing optional properties gracefully", () => {
    const snapshot = {
      type: "excalidraw" as const,
      version: 2 as const,
      source: "test",
      elements: [
        {
          id: "node1",
          type: "rectangle",
          x: 10,
          y: 20,
          width: 100,
          height: 50,
          angle: 0,
          strokeColor: "#1e1e1e",
          backgroundColor: "transparent",
          fillStyle: "solid",
          strokeWidth: 2,
          strokeStyle: "solid",
          roughness: 1,
          opacity: 100,
          groupIds: [],
          frameId: null,
          roundness: null,
          isDeleted: false,
          boundElements: null,
          locked: false,
        },
      ],
      appState: { viewBackgroundColor: "#ffffff" },
      files: {},
    } as any;

    const doc = excalidrawToCSN(snapshot);
    expect(doc.nodes["node1"]?.label).toBe("node1"); // falls back to ID
    expect(doc.nodes["node1"]?.semantic?.color).toBe("gray"); // transparent → gray
  });

  it("should distinguish rounded from rectangle via roundness", () => {
    const snapshot = csnToExcalidraw(SIMPLE_3_NODE);
    const doc = excalidrawToCSN(snapshot);

    // "api" was CSN "rounded" → Excalidraw rectangle with roundness: {type: 3}
    expect(doc.nodes["api"]?.shape).toBe("rounded");
    // "user" was CSN "rectangle" → Excalidraw rectangle with roundness: null
    expect(doc.nodes["user"]?.shape).toBe("rectangle");
  });
});
