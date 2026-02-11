import { describe, it, expect } from "vitest";
import { validateCSN } from "../validate";
import {
  createDocument,
  SIMPLE_3_NODE,
  DIAMOND_FLOW,
  GROUPED_ARCHITECTURE,
} from "../fixtures";

describe("validateCSN", () => {
  // --- Valid documents ---

  it("should accept a minimal valid document", () => {
    const doc = createDocument({
      nodes: { a: { label: "A", shape: "rectangle", pos: [0, 0], size: [100, 50] } },
      edges: {},
    });
    const result = validateCSN(doc);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("should accept SIMPLE_3_NODE fixture", () => {
    const result = validateCSN(SIMPLE_3_NODE);
    expect(result.valid).toBe(true);
  });

  it("should accept DIAMOND_FLOW fixture", () => {
    const result = validateCSN(DIAMOND_FLOW);
    expect(result.valid).toBe(true);
  });

  it("should accept GROUPED_ARCHITECTURE fixture", () => {
    const result = validateCSN(GROUPED_ARCHITECTURE);
    expect(result.valid).toBe(true);
  });

  // --- Schema errors ---

  it("should reject non-object input", () => {
    const result = validateCSN("not an object");
    expect(result.valid).toBe(false);
    expect(result.errors[0]?.code).toBe("INVALID_TYPE");
  });

  it("should reject missing version", () => {
    const result = validateCSN({
      canvas: { direction: "LR" },
      nodes: {},
      edges: {},
    });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.path === "version")).toBe(true);
  });

  it("should reject invalid direction", () => {
    const result = validateCSN({
      version: "1.0",
      canvas: { direction: "INVALID" },
      nodes: {},
      edges: {},
    });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.path === "canvas.direction")).toBe(true);
  });

  it("should reject missing node label", () => {
    const result = validateCSN({
      version: "1.0",
      canvas: { direction: "LR" },
      nodes: { a: { shape: "rectangle", pos: [0, 0], size: [100, 50] } },
      edges: {},
    });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.path === "nodes.a.label")).toBe(true);
  });

  it("should reject invalid node shape", () => {
    const result = validateCSN({
      version: "1.0",
      canvas: { direction: "LR" },
      nodes: {
        a: { label: "A", shape: "hexagon", pos: [0, 0], size: [100, 50] },
      },
      edges: {},
    });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.path === "nodes.a.shape")).toBe(true);
  });

  it("should reject invalid semantic color", () => {
    const result = validateCSN({
      version: "1.0",
      canvas: { direction: "LR" },
      nodes: {
        a: {
          label: "A",
          shape: "rectangle",
          pos: [0, 0],
          size: [100, 50],
          semantic: { color: "pink" },
        },
      },
      edges: {},
    });
    expect(result.valid).toBe(false);
    expect(
      result.errors.some((e) => e.path === "nodes.a.semantic.color"),
    ).toBe(true);
  });

  // --- Semantic errors (dangling refs) ---

  it("should reject edge with dangling 'from' reference", () => {
    const result = validateCSN({
      version: "1.0",
      canvas: { direction: "LR" },
      nodes: { b: { label: "B", shape: "rectangle", pos: [0, 0], size: [100, 50] } },
      edges: { e: { from: "nonexistent", to: "b" } },
    });
    expect(result.valid).toBe(false);
    expect(
      result.errors.some(
        (e) => e.path === "edges.e.from" && e.code === "DANGLING_REF",
      ),
    ).toBe(true);
  });

  it("should reject edge with dangling 'to' reference", () => {
    const result = validateCSN({
      version: "1.0",
      canvas: { direction: "LR" },
      nodes: { a: { label: "A", shape: "rectangle", pos: [0, 0], size: [100, 50] } },
      edges: { e: { from: "a", to: "ghost" } },
    });
    expect(result.valid).toBe(false);
    expect(
      result.errors.some(
        (e) => e.path === "edges.e.to" && e.code === "DANGLING_REF",
      ),
    ).toBe(true);
  });

  it("should reject group with dangling node reference", () => {
    const result = validateCSN({
      version: "1.0",
      canvas: { direction: "LR" },
      nodes: { a: { label: "A", shape: "rectangle", pos: [0, 0], size: [100, 50] } },
      edges: {},
      groups: { g: { contains: ["a", "missing"] } },
    });
    expect(result.valid).toBe(false);
    expect(
      result.errors.some(
        (e) => e.path === "groups.g.contains" && e.code === "DANGLING_REF",
      ),
    ).toBe(true);
  });

  it("should reject invalid edge style", () => {
    const result = validateCSN({
      version: "1.0",
      canvas: { direction: "LR" },
      nodes: {
        a: { label: "A", shape: "rectangle", pos: [0, 0], size: [100, 50] },
        b: { label: "B", shape: "rectangle", pos: [200, 0], size: [100, 50] },
      },
      edges: { e: { from: "a", to: "b", style: "wavy" } },
    });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.path === "edges.e.style")).toBe(true);
  });
});
