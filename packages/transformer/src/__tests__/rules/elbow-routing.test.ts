import { describe, it, expect } from "vitest";
import { csnToExcalidraw } from "../../csn-to-excalidraw";
import type { ExcalidrawElement } from "../../csn-to-excalidraw";
import { createDocument } from "@canvas/csn";
import { elbowRouting } from "../../rules/elbow-routing";
import { buildRuleContext } from "../../rules/index";

function findEl(elements: ExcalidrawElement[], id: string) {
  return elements.find((e) => e.id === id);
}

describe("elbowRouting", () => {
  // Two groups side by side with a cross-group arrow
  const sideByDoc = createDocument({
    nodes: {
      a: { label: "A", shape: "rectangle", pos: [50, 80], size: [100, 60] },
      b: { label: "B", shape: "rectangle", pos: [350, 80], size: [100, 60] },
    },
    edges: {
      e1: { from: "a", to: "b", label: "cross", style: "solid" },
    },
    groups: {
      left: { label: "Left", contains: ["a"], pos: [20, 50], size: [180, 120] },
      right: { label: "Right", contains: ["b"], pos: [300, 50], size: [180, 120] },
    },
  });

  // Two groups stacked vertically
  const stackedDoc = createDocument({
    nodes: {
      top: { label: "Top", shape: "rectangle", pos: [100, 30], size: [100, 60] },
      bot: { label: "Bot", shape: "rectangle", pos: [100, 230], size: [100, 60] },
    },
    edges: {
      e1: { from: "top", to: "bot", style: "solid" },
    },
    groups: {
      upper: { label: "Upper", contains: ["top"], pos: [50, 10], size: [200, 110] },
      lower: { label: "Lower", contains: ["bot"], pos: [50, 200], size: [200, 110] },
    },
  });

  it("should convert cross-group arrow to elbowed", () => {
    // Use L1 only, then apply elbowRouting manually
    const snapshot = csnToExcalidraw(sideByDoc, { rules: [] });
    const ctx = buildRuleContext(sideByDoc);
    const result = elbowRouting(snapshot, ctx);

    const e1 = findEl(result.elements, "e1");
    expect(e1).toBeDefined();
    expect((e1 as any).elbowed).toBe(true);
    expect((e1 as any).startBinding.fixedPoint).toBeDefined();
    expect((e1 as any).endBinding.fixedPoint).toBeDefined();
  });

  it("should set fixedPoint for horizontal routing", () => {
    const snapshot = csnToExcalidraw(sideByDoc, { rules: [] });
    const ctx = buildRuleContext(sideByDoc);
    const result = elbowRouting(snapshot, ctx);

    const e1 = findEl(result.elements, "e1");
    // A → B horizontally: exit A right [1, 0.5], enter B left [0, 0.5]
    expect((e1 as any).startBinding.fixedPoint).toEqual([1, 0.5]);
    expect((e1 as any).endBinding.fixedPoint).toEqual([0, 0.5]);
  });

  it("should set fixedPoint for vertical routing", () => {
    const snapshot = csnToExcalidraw(stackedDoc, { rules: [] });
    const ctx = buildRuleContext(stackedDoc);
    const result = elbowRouting(snapshot, ctx);

    const e1 = findEl(result.elements, "e1");
    expect((e1 as any).elbowed).toBe(true);
    // top → bot vertically: exit top bottom [0.5, 1], enter bot top [0.5, 0]
    expect((e1 as any).startBinding.fixedPoint).toEqual([0.5, 1]);
    expect((e1 as any).endBinding.fixedPoint).toEqual([0.5, 0]);
  });

  it("should not elbow arrows within the same group", () => {
    const doc = createDocument({
      nodes: {
        a: { label: "A", shape: "rectangle", pos: [50, 50], size: [80, 40] },
        b: { label: "B", shape: "rectangle", pos: [200, 50], size: [80, 40] },
      },
      edges: {
        e1: { from: "a", to: "b", style: "solid" },
      },
      groups: {
        g: { label: "G", contains: ["a", "b"], pos: [20, 20], size: [300, 100] },
      },
    });

    const snapshot = csnToExcalidraw(doc, { rules: [] });
    const ctx = buildRuleContext(doc);
    const result = elbowRouting(snapshot, ctx);

    const e1 = findEl(result.elements, "e1");
    expect((e1 as any).elbowed).toBe(false); // stays straight
  });

  it("should not elbow arrows involving ungrouped nodes", () => {
    const doc = createDocument({
      nodes: {
        free: { label: "Free", shape: "rectangle", pos: [50, 50], size: [80, 40] },
        grouped: { label: "Grouped", shape: "rectangle", pos: [250, 50], size: [80, 40] },
      },
      edges: {
        e1: { from: "free", to: "grouped", style: "solid" },
      },
      groups: {
        g: { label: "G", contains: ["grouped"], pos: [220, 20], size: [150, 100] },
      },
    });

    const snapshot = csnToExcalidraw(doc, { rules: [] });
    const ctx = buildRuleContext(doc);
    const result = elbowRouting(snapshot, ctx);

    const e1 = findEl(result.elements, "e1");
    expect((e1 as any).elbowed).toBe(false);
  });

  it("should handle document with no groups", () => {
    const doc = createDocument({
      nodes: {
        a: { label: "A", shape: "rectangle", pos: [0, 0], size: [80, 40] },
        b: { label: "B", shape: "rectangle", pos: [200, 0], size: [80, 40] },
      },
      edges: {
        e1: { from: "a", to: "b", style: "solid" },
      },
    });

    const snapshot = csnToExcalidraw(doc, { rules: [] });
    const ctx = buildRuleContext(doc);
    const result = elbowRouting(snapshot, ctx);

    // Should be unchanged — no groups means no cross-group arrows
    expect(result).toBe(snapshot);
  });

  it("should offset parallel arrows in the same corridor", () => {
    const doc = createDocument({
      nodes: {
        a: { label: "A", shape: "rectangle", pos: [50, 50], size: [80, 40] },
        b: { label: "B", shape: "rectangle", pos: [50, 150], size: [80, 40] },
        c: { label: "C", shape: "rectangle", pos: [350, 100], size: [80, 40] },
      },
      edges: {
        e1: { from: "a", to: "c", style: "solid" },
        e2: { from: "b", to: "c", style: "solid" },
      },
      groups: {
        left: { label: "L", contains: ["a", "b"], pos: [20, 20], size: [150, 200] },
        right: { label: "R", contains: ["c"], pos: [300, 70], size: [160, 100] },
      },
    });

    const snapshot = csnToExcalidraw(doc, { rules: [] });
    const ctx = buildRuleContext(doc);
    const result = elbowRouting(snapshot, ctx);

    const e1 = findEl(result.elements, "e1");
    const e2 = findEl(result.elements, "e2");
    expect((e1 as any).elbowed).toBe(true);
    expect((e2 as any).elbowed).toBe(true);

    // Both should be elbowed but with different corridor offsets
    // so they don't overlap in the gap
    const e1Points = (e1 as any).points as number[][];
    const e2Points = (e2 as any).points as number[][];
    // If they have L-shaped routes through the same corridor,
    // the corridor x positions should differ
    if (e1Points.length > 2 && e2Points.length > 2) {
      const e1CorridorX = e1Points[1][0] + e1!.x;
      const e2CorridorX = e2Points[1][0] + e2!.x;
      expect(e1CorridorX).not.toBe(e2CorridorX);
    }
  });
});
