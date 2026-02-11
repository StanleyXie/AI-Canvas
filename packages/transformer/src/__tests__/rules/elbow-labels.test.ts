import { describe, it, expect } from "vitest";
import { csnToExcalidraw } from "../../csn-to-excalidraw";
import type { ExcalidrawElement } from "../../csn-to-excalidraw";
import { createDocument } from "@canvas/csn";
import { elbowRouting } from "../../rules/elbow-routing";
import { elbowLabels } from "../../rules/elbow-labels";
import { buildRuleContext } from "../../rules/index";

function findEl(elements: ExcalidrawElement[], id: string) {
  return elements.find((e) => e.id === id);
}

describe("elbowLabels", () => {
  // Groups must overlap in y to create a vertical gap corridor
  const doc = createDocument({
    nodes: {
      a: { label: "A", shape: "rectangle", pos: [50, 80], size: [100, 60] },
      b: { label: "B", shape: "rectangle", pos: [350, 200], size: [100, 60] },
    },
    edges: {
      e1: { from: "a", to: "b", label: "test label", style: "solid" },
    },
    groups: {
      left: { label: "Left", contains: ["a"], pos: [20, 30], size: [180, 270] },
      right: { label: "Right", contains: ["b"], pos: [300, 30], size: [180, 270] },
    },
  });

  it("should reposition label on longest segment of elbowed arrow", () => {
    const snapshot = csnToExcalidraw(doc, { rules: [] });
    const ctx = buildRuleContext(doc);

    // Apply elbowRouting first
    const routed = elbowRouting(snapshot, ctx);
    const e1 = findEl(routed.elements, "e1");
    expect((e1 as any).elbowed).toBe(true);

    // Get label position before elbowLabels
    const labelBefore = findEl(routed.elements, "e1_label");
    expect(labelBefore).toBeDefined();
    const xBefore = labelBefore!.x;
    const yBefore = labelBefore!.y;

    // Apply elbowLabels
    const result = elbowLabels(routed, ctx);
    const labelAfter = findEl(result.elements, "e1_label");
    expect(labelAfter).toBeDefined();

    // Label should have moved (it's on the longest segment now)
    // The exact position depends on the route, but it should be different
    // from the original straight-line midpoint
    const moved = labelAfter!.x !== xBefore || labelAfter!.y !== yBefore;
    expect(moved).toBe(true);
  });

  it("should not affect labels on non-elbowed arrows", () => {
    const doc2 = createDocument({
      nodes: {
        x: { label: "X", shape: "rectangle", pos: [0, 0], size: [80, 40] },
        y: { label: "Y", shape: "rectangle", pos: [200, 0], size: [80, 40] },
      },
      edges: {
        e1: { from: "x", to: "y", label: "straight", style: "solid" },
      },
    });

    const snapshot = csnToExcalidraw(doc2, { rules: [] });
    const ctx = buildRuleContext(doc2);
    const result = elbowLabels(snapshot, ctx);

    const labelBefore = findEl(snapshot.elements, "e1_label");
    const labelAfter = findEl(result.elements, "e1_label");
    expect(labelAfter!.x).toBe(labelBefore!.x);
    expect(labelAfter!.y).toBe(labelBefore!.y);
  });
});
