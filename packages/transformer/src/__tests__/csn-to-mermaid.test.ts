import { describe, it, expect } from "vitest";
import { csnToMermaid } from "../csn-to-mermaid";
import {
  SIMPLE_3_NODE,
  DIAMOND_FLOW,
  GROUPED_ARCHITECTURE,
  createDocument,
} from "@canvas/csn";

describe("csnToMermaid", () => {
  it("should generate valid Mermaid for SIMPLE_3_NODE", () => {
    const mermaid = csnToMermaid(SIMPLE_3_NODE);

    // Should have direction header
    expect(mermaid).toContain("graph LR");

    // Should have all nodes
    expect(mermaid).toContain('user["User"]');
    expect(mermaid).toContain('api("API Gateway")');
    expect(mermaid).toContain('db[("Database")]');

    // Should have edges with labels
    expect(mermaid).toContain("user -->|REST| api");
    expect(mermaid).toContain("api -->|query| db");
  });

  it("should generate valid Mermaid for DIAMOND_FLOW", () => {
    const mermaid = csnToMermaid(DIAMOND_FLOW);

    expect(mermaid).toContain("graph LR");
    expect(mermaid).toContain('start("Start")');
    expect(mermaid).toContain('process["Process"]');
    expect(mermaid).toContain('validate{"Validate"}');
    expect(mermaid).toContain('end("End")');

    // Dashed edge with label
    expect(mermaid).toContain("validate -.->|ok| end");
  });

  it("should generate subgraphs for GROUPED_ARCHITECTURE", () => {
    const mermaid = csnToMermaid(GROUPED_ARCHITECTURE);
    const lines = mermaid.split("\n");

    expect(mermaid).toContain('subgraph backend["Backend Services"]');

    // Find lines between subgraph and end
    const subgraphIdx = lines.findIndex((l) => l.includes("subgraph backend"));
    const endIdx = lines.findIndex((l, i) => i > subgraphIdx && l.trim() === "end");
    expect(subgraphIdx).toBeGreaterThan(-1);
    expect(endIdx).toBeGreaterThan(subgraphIdx);

    const subgraphLines = lines.slice(subgraphIdx + 1, endIdx).join("\n");
    expect(subgraphLines).toContain("api");
    expect(subgraphLines).toContain("db");
    expect(subgraphLines).toContain("cache");

    // "user" node should NOT be inside subgraph (it's ungrouped)
    expect(subgraphLines).not.toContain("user");
  });

  it("should handle nodes with no edges", () => {
    const doc = createDocument({
      nodes: {
        alone: {
          label: "Lonely Node",
          shape: "rectangle",
          pos: [0, 0],
          size: [120, 60],
        },
      },
    });
    const mermaid = csnToMermaid(doc);

    expect(mermaid).toContain("graph LR");
    expect(mermaid).toContain('alone["Lonely Node"]');
  });

  it("should handle edges without labels", () => {
    const doc = createDocument({
      nodes: {
        a: { label: "A", shape: "rectangle", pos: [0, 0], size: [100, 50] },
        b: { label: "B", shape: "rectangle", pos: [200, 0], size: [100, 50] },
      },
      edges: {
        e1: { from: "a", to: "b", style: "solid" },
      },
    });
    const mermaid = csnToMermaid(doc);

    expect(mermaid).toContain("a --> b");
    // Should NOT have |label| syntax
    expect(mermaid).not.toContain("|");
  });

  it("should map all shape types correctly", () => {
    const doc = createDocument({
      nodes: {
        rect: { label: "Rect", shape: "rectangle", pos: [0, 0], size: [100, 50] },
        round: { label: "Round", shape: "rounded", pos: [0, 0], size: [100, 50] },
        dia: { label: "Diamond", shape: "diamond", pos: [0, 0], size: [100, 50] },
        circ: { label: "Circle", shape: "ellipse", pos: [0, 0], size: [100, 50] },
        cyl: { label: "Cylinder", shape: "cylinder", pos: [0, 0], size: [100, 50] },
      },
    });
    const mermaid = csnToMermaid(doc);

    expect(mermaid).toContain('rect["Rect"]');    // [text]
    expect(mermaid).toContain('round("Round")');  // (text)
    expect(mermaid).toContain('dia{"Diamond"}');  // {text}
    expect(mermaid).toContain('circ(("Circle"))');   // ((text))
    expect(mermaid).toContain('cyl[("Cylinder")]');  // [(text)]
  });

  it("should use TD direction when specified", () => {
    const doc = createDocument({
      canvas: { direction: "TD" },
      nodes: {
        a: { label: "A", shape: "rectangle", pos: [0, 0], size: [100, 50] },
      },
    });
    const mermaid = csnToMermaid(doc);
    expect(mermaid).toContain("graph TD");
  });

  it("should handle dashed and dotted edge styles", () => {
    const doc = createDocument({
      nodes: {
        a: { label: "A", shape: "rectangle", pos: [0, 0], size: [100, 50] },
        b: { label: "B", shape: "rectangle", pos: [200, 0], size: [100, 50] },
        c: { label: "C", shape: "rectangle", pos: [400, 0], size: [100, 50] },
      },
      edges: {
        e1: { from: "a", to: "b", style: "dashed" },
        e2: { from: "b", to: "c", style: "dotted" },
      },
    });
    const mermaid = csnToMermaid(doc);

    expect(mermaid).toContain("a -.-> b");
    expect(mermaid).toContain("b -.-> c"); // dotted maps to dashed in Mermaid
  });
});
