import { describe, it, expect } from "vitest";
import type { CSNDocument } from "../types";

describe("CSN Types", () => {
  it("should allow creating a valid CSNDocument literal", () => {
    const doc: CSNDocument = {
      version: "1.0",
      canvas: { direction: "LR" },
      nodes: {
        a: { label: "A", shape: "rectangle", pos: [0, 0], size: [120, 60] },
      },
      edges: {
        e1: { from: "a", to: "a" },
      },
    };
    expect(doc.version).toBe("1.0");
    expect(doc.canvas.direction).toBe("LR");
    expect(Object.keys(doc.nodes)).toHaveLength(1);
    expect(Object.keys(doc.edges)).toHaveLength(1);
  });

  it("should allow optional fields", () => {
    const doc: CSNDocument = {
      version: "1.0",
      canvas: { direction: "TD", bounds: [800, 600] },
      nodes: {
        x: {
          label: "X",
          shape: "diamond",
          pos: [100, 200],
          size: [80, 80],
          semantic: { color: "red", icon: "warning", role: "alert" },
        },
      },
      edges: {},
      groups: {
        g1: { label: "Group 1", contains: ["x"], pos: [50, 150], size: [200, 200] },
      },
      zOrder: ["x", "g1"],
    };
    expect(doc.groups).toBeDefined();
    expect(doc.zOrder).toHaveLength(2);
    expect(doc.canvas.bounds).toEqual([800, 600]);
  });

  it("should allow all node shapes", () => {
    const shapes = ["rectangle", "rounded", "diamond", "ellipse", "cylinder"] as const;
    for (const shape of shapes) {
      const doc: CSNDocument = {
        version: "1.0",
        canvas: { direction: "LR" },
        nodes: { n: { label: "N", shape, pos: [0, 0], size: [100, 50] } },
        edges: {},
      };
      expect(doc.nodes["n"]?.shape).toBe(shape);
    }
  });

  it("should allow all edge styles", () => {
    const styles = ["solid", "dashed", "dotted"] as const;
    for (const style of styles) {
      const doc: CSNDocument = {
        version: "1.0",
        canvas: { direction: "LR" },
        nodes: {
          a: { label: "A", shape: "rectangle", pos: [0, 0], size: [100, 50] },
          b: { label: "B", shape: "rectangle", pos: [200, 0], size: [100, 50] },
        },
        edges: { e: { from: "a", to: "b", style } },
      };
      expect(doc.edges["e"]?.style).toBe(style);
    }
  });
});
