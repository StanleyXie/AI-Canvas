import { describe, it, expect } from "vitest";
import { csnToExcalidraw } from "../../csn-to-excalidraw";
import type { ExcalidrawElement } from "../../csn-to-excalidraw";
import { createDocument } from "@canvas/csn";
import { elbowRouting } from "../../rules/elbow-routing";
import { buildRuleContext } from "../../rules/index";

function findEl(elements: ExcalidrawElement[], id: string) {
  return elements.find((e) => e.id === id);
}

describe("endpoint separation (integrated in elbowRouting)", () => {
  it("should spread arrows that share the same target entry side", () => {
    const doc = createDocument({
      nodes: {
        a: { label: "A", shape: "rectangle", pos: [50, 50], size: [80, 40] },
        b: { label: "B", shape: "rectangle", pos: [50, 150], size: [80, 40] },
        c: { label: "C", shape: "rectangle", pos: [350, 100], size: [100, 60] },
      },
      edges: {
        e1: { from: "a", to: "c", style: "solid" },
        e2: { from: "b", to: "c", style: "solid" },
      },
      groups: {
        left: { label: "L", contains: ["a", "b"], pos: [20, 20], size: [150, 200] },
        right: { label: "R", contains: ["c"], pos: [300, 70], size: [180, 120] },
      },
    });

    const snapshot = csnToExcalidraw(doc, { rules: [] });
    const ctx = buildRuleContext(doc);

    // elbowRouting now includes endpoint separation
    const routed = elbowRouting(snapshot, ctx);
    const e1 = findEl(routed.elements, "e1");
    const e2 = findEl(routed.elements, "e2");

    // After routing+separation, fixedPoints should differ
    const fp1 = (e1 as any).endBinding.fixedPoint;
    const fp2 = (e2 as any).endBinding.fixedPoint;
    expect(fp1[0]).toBe(0); // still left side
    expect(fp2[0]).toBe(0); // still left side
    expect(fp1[1]).not.toBe(fp2[1]); // different y positions

    // Waypoints should be properly elbowed (4 points for different Y values)
    const pts1 = (e1 as any).points;
    const pts2 = (e2 as any).points;
    expect(pts1.length).toBe(4); // L-shaped through corridor
    expect(pts2.length).toBe(4);
  });

  it("should not affect single arrows", () => {
    const doc = createDocument({
      nodes: {
        a: { label: "A", shape: "rectangle", pos: [50, 80], size: [80, 40] },
        b: { label: "B", shape: "rectangle", pos: [350, 80], size: [80, 40] },
      },
      edges: {
        e1: { from: "a", to: "b", style: "solid" },
      },
      groups: {
        left: { label: "L", contains: ["a"], pos: [20, 50], size: [150, 100] },
        right: { label: "R", contains: ["b"], pos: [300, 50], size: [160, 100] },
      },
    });

    const snapshot = csnToExcalidraw(doc, { rules: [] });
    const ctx = buildRuleContext(doc);
    const routed = elbowRouting(snapshot, ctx);

    const e1 = findEl(routed.elements, "e1");
    // Single arrow — fixedPoint should remain at center
    expect((e1 as any).endBinding.fixedPoint).toEqual([0, 0.5]);
  });
});
