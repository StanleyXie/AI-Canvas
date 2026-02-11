import { describe, it, expect } from "vitest";
import {
  rectEdgePoint,
  nodeEdgePos,
  computeGroupBounds,
  computeBoundsFromNodes,
  findGapCorridors,
  longestSegmentMidpoint,
} from "../geometry";
import type { BoundingBox } from "../geometry";
import type { CSNNode, CSNGroup } from "@canvas/csn";

describe("rectEdgePoint", () => {
  it("should return right edge for target to the right", () => {
    const [x, y] = rectEdgePoint(100, 100, 50, 30, 200, 100);
    expect(x).toBe(150); // right edge
    expect(y).toBe(100); // same y (horizontal)
  });

  it("should return bottom edge for target below", () => {
    const [x, y] = rectEdgePoint(100, 100, 50, 30, 100, 200);
    expect(x).toBe(100); // same x (vertical)
    expect(y).toBe(130); // bottom edge
  });

  it("should return center for coincident points", () => {
    const [x, y] = rectEdgePoint(100, 100, 50, 30, 100, 100);
    expect(x).toBe(100);
    expect(y).toBe(100);
  });

  it("should handle diagonal target", () => {
    const [x, y] = rectEdgePoint(100, 100, 60, 30, 200, 200);
    // 45° angle, halfW=60 > halfH=30, so exits through top/bottom edge
    expect(y).toBe(130); // bottom edge
    expect(x).toBeCloseTo(130, 0); // proportional x
  });
});

describe("nodeEdgePos", () => {
  const node: CSNNode = { label: "Test", shape: "rectangle", pos: [100, 200], size: [80, 40] };

  it("should compute top center", () => {
    expect(nodeEdgePos(node, [0.5, 0])).toEqual([140, 200]);
  });

  it("should compute right center", () => {
    expect(nodeEdgePos(node, [1, 0.5])).toEqual([180, 220]);
  });

  it("should compute bottom center", () => {
    expect(nodeEdgePos(node, [0.5, 1])).toEqual([140, 240]);
  });

  it("should compute left center", () => {
    expect(nodeEdgePos(node, [0, 0.5])).toEqual([100, 220]);
  });
});

describe("computeGroupBounds", () => {
  const nodes: Record<string, CSNNode> = {
    a: { label: "A", shape: "rectangle", pos: [100, 50], size: [80, 40] },
    b: { label: "B", shape: "rectangle", pos: [200, 100], size: [80, 40] },
  };

  it("should use explicit pos/size when provided", () => {
    const group: CSNGroup = { contains: ["a", "b"], pos: [50, 20], size: [300, 200] };
    const bounds = computeGroupBounds(group, nodes);
    expect(bounds).toEqual({ x: 50, y: 20, w: 300, h: 200 });
  });

  it("should compute from nodes when no pos/size", () => {
    const group: CSNGroup = { contains: ["a", "b"] };
    const bounds = computeGroupBounds(group, nodes);
    // min: (100, 50), max: (280, 140), padding=30
    expect(bounds.x).toBe(70);  // 100 - 30
    expect(bounds.y).toBe(20);  // 50 - 30
    expect(bounds.w).toBe(240); // (280 - 70) + 2*30... actually: (280-100) + 2*30 = 240
    expect(bounds.h).toBe(150); // (140-50) + 2*30 = 150
  });
});

describe("findGapCorridors", () => {
  it("should find horizontal gap between stacked groups", () => {
    const bounds = new Map<string, BoundingBox>([
      ["top", { x: 0, y: 0, w: 200, h: 100 }],
      ["bottom", { x: 0, y: 150, w: 200, h: 100 }],
    ]);
    const corridors = findGapCorridors(bounds);
    expect(corridors).toHaveLength(1);
    expect(corridors[0].axis).toBe("horizontal");
    expect(corridors[0].position).toBe(125); // (100 + 150) / 2
    expect(corridors[0].range).toEqual([0, 200]);
  });

  it("should find vertical gap between side-by-side groups", () => {
    const bounds = new Map<string, BoundingBox>([
      ["left", { x: 0, y: 0, w: 100, h: 200 }],
      ["right", { x: 150, y: 0, w: 100, h: 200 }],
    ]);
    const corridors = findGapCorridors(bounds);
    expect(corridors).toHaveLength(1);
    expect(corridors[0].axis).toBe("vertical");
    expect(corridors[0].position).toBe(125); // (100 + 150) / 2
    expect(corridors[0].range).toEqual([0, 200]);
  });

  it("should find both gaps for L-shaped layout", () => {
    const bounds = new Map<string, BoundingBox>([
      ["top", { x: 0, y: 0, w: 400, h: 100 }],
      ["left", { x: 0, y: 150, w: 180, h: 200 }],
      ["right", { x: 250, y: 150, w: 200, h: 200 }],
    ]);
    const corridors = findGapCorridors(bounds);
    // top-left: horizontal gap
    // top-right: horizontal gap
    // left-right: vertical gap
    expect(corridors.length).toBeGreaterThanOrEqual(3);
  });

  it("should not find corridor when gap is too small", () => {
    const bounds = new Map<string, BoundingBox>([
      ["a", { x: 0, y: 0, w: 100, h: 100 }],
      ["b", { x: 0, y: 105, w: 100, h: 100 }], // only 5px gap
    ]);
    const corridors = findGapCorridors(bounds);
    expect(corridors).toHaveLength(0);
  });
});

describe("longestSegmentMidpoint", () => {
  it("should find midpoint of longest segment", () => {
    const points: [number, number][] = [
      [0, 0],
      [0, 100],  // length 100
      [300, 100], // length 300 — longest
      [300, 200], // length 100
    ];
    const result = longestSegmentMidpoint(points);
    expect(result.x).toBe(150); // midpoint of (0,100)→(300,100)
    expect(result.y).toBe(100);
    expect(result.segmentIndex).toBe(1);
  });

  it("should handle two-point path", () => {
    const points: [number, number][] = [[0, 0], [100, 0]];
    const result = longestSegmentMidpoint(points);
    expect(result.x).toBe(50);
    expect(result.y).toBe(0);
  });
});
