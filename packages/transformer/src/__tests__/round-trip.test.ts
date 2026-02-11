import { describe, it, expect } from "vitest";
import {
  csnToExcalidraw,
  excalidrawToCSN,
  mermaidToCSN,
  csnToMermaid,
} from "../index";
import {
  SIMPLE_3_NODE,
  DIAMOND_FLOW,
  GROUPED_ARCHITECTURE,
} from "@canvas/csn";

describe("Round-trip Fidelity", () => {
  describe("CSN → Excalidraw → CSN", () => {
    it("should preserve logical structure and positions for SIMPLE_3_NODE", () => {
      const snapshot = csnToExcalidraw(SIMPLE_3_NODE);
      const result = excalidrawToCSN(snapshot);

      expect(Object.keys(result.nodes)).toHaveLength(
        Object.keys(SIMPLE_3_NODE.nodes).length,
      );
      expect(Object.keys(result.edges)).toHaveLength(
        Object.keys(SIMPLE_3_NODE.edges).length,
      );

      for (const [id, node] of Object.entries(SIMPLE_3_NODE.nodes)) {
        expect(result.nodes[id]).toBeDefined();
        expect(result.nodes[id]?.label).toBe(node.label);
        expect(result.nodes[id]?.pos).toEqual(node.pos);
        expect(result.nodes[id]?.size).toEqual(node.size);
      }
    });

    it("should preserve groups and absolute positions for GROUPED_ARCHITECTURE", () => {
      const snapshot = csnToExcalidraw(GROUPED_ARCHITECTURE);
      const result = excalidrawToCSN(snapshot);

      expect(result.groups).toBeDefined();
      expect(result.groups?.["backend"]).toBeDefined();
      expect(result.groups?.["backend"]?.contains).toEqual(
        expect.arrayContaining(
          GROUPED_ARCHITECTURE.groups!["backend"]!.contains,
        ),
      );

      for (const [id, node] of Object.entries(GROUPED_ARCHITECTURE.nodes)) {
        expect(result.nodes[id]?.pos).toEqual(node.pos);
      }
    });
  });

  describe("Mermaid → CSN → Mermaid", () => {
    it("should preserve logical structure for a basic flow", async () => {
      const originalMermaid =
        "graph LR\n  A[User] -->|REST| B(API)\n  B --> C[(DB)]";
      const csn = await mermaidToCSN(originalMermaid);
      const resultMermaid = csnToMermaid(csn);

      expect(resultMermaid).toContain("graph LR");
      expect(resultMermaid).toContain("User");
      expect(resultMermaid).toContain("API");
      expect(resultMermaid).toContain("DB");
      expect(resultMermaid).toContain("REST");

      const csn2 = await mermaidToCSN(resultMermaid);
      expect(Object.keys(csn2.nodes)).toHaveLength(3);
      expect(Object.keys(csn2.edges)).toHaveLength(2);
    });
  });

  describe("CSN → Mermaid → CSN", () => {
    it("should preserve logical structure (node count, edge count, labels)", async () => {
      const mermaid = csnToMermaid(SIMPLE_3_NODE);
      const result = await mermaidToCSN(mermaid);

      expect(Object.keys(result.nodes)).toHaveLength(
        Object.keys(SIMPLE_3_NODE.nodes).length,
      );
      expect(Object.keys(result.edges)).toHaveLength(
        Object.keys(SIMPLE_3_NODE.edges).length,
      );

      const originalLabels = Object.values(SIMPLE_3_NODE.nodes)
        .map((n) => n.label)
        .sort();
      const resultLabels = Object.values(result.nodes)
        .map((n) => n.label)
        .sort();
      expect(resultLabels).toEqual(originalLabels);
    });
  });
});
