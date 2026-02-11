import { describe, it, expect } from "vitest";
import { mermaidToCSN } from "../mermaid-to-csn";

describe("mermaidToCSN", () => {
    it("should parse a basic graph with node shapes and edge labels", async () => {
        const mermaid = "graph LR\n  A[User] -->|REST| B(API Gateway)\n  B -->|query| C[(Database)]";
        const doc = await mermaidToCSN(mermaid);

        expect(doc.canvas.direction).toBe("LR");

        // Check nodes
        expect(doc.nodes["A"]).toBeDefined();
        expect(doc.nodes["A"]?.label).toBe("User");
        expect(doc.nodes["A"]?.shape).toBe("rectangle");

        expect(doc.nodes["B"]).toBeDefined();
        expect(doc.nodes["B"]?.label).toBe("API Gateway");
        expect(doc.nodes["B"]?.shape).toBe("rounded");

        expect(doc.nodes["C"]).toBeDefined();
        expect(doc.nodes["C"]?.label).toBe("Database");
        expect(doc.nodes["C"]?.shape).toBe("cylinder");

        // Check edges
        const edges = Object.values(doc.edges);
        expect(edges).toHaveLength(2);

        const edge1 = edges.find(e => e.from === "A" && e.to === "B");
        expect(edge1).toBeDefined();
        expect(edge1?.label).toBe("REST");

        const edge2 = edges.find(e => e.from === "B" && e.to === "C");
        expect(edge2).toBeDefined();
        expect(edge2?.label).toBe("query");
    });

    it("should parse diamond flow with dashed edges", async () => {
        const mermaid = "graph TD\n  S(Start) --> P{Decision}\n  P -.->|yes| E(End)\n  P -->|no| S";
        const doc = await mermaidToCSN(mermaid);

        expect(doc.canvas.direction).toBe("TD");
        expect(doc.nodes["P"]?.shape).toBe("diamond");

        const dashedEdge = Object.values(doc.edges).find(e => e.label === "yes");
        expect(dashedEdge?.style).toBe("dashed");
    });

    it("should parse thick edges", async () => {
        const mermaid = "graph LR\n  A ==> B";
        const doc = await mermaidToCSN(mermaid);

        // In mapping.ts, thick_point maps to solid for now (MVP)
        const edge = Object.values(doc.edges)[0];
        expect(edge?.from).toBe("A");
        expect(edge?.to).toBe("B");
        expect(edge?.style).toBe("solid");
    });

    it("should parse subgraph syntax and create groups", async () => {
        const mermaid = `
graph LR
  subgraph auth[Authentication]
    A[Login] --> B[Verify]
  end
  C[User] --> A
`;
        const doc = await mermaidToCSN(mermaid);

        expect(doc.groups).toBeDefined();
        expect(doc.groups?.["auth"]).toBeDefined();
        expect(doc.groups?.["auth"]?.label).toBe("Authentication");
        expect(doc.groups?.["auth"]?.contains).toContain("A");
        expect(doc.groups?.["auth"]?.contains).toContain("B");
        expect(doc.groups?.["auth"]?.contains).not.toContain("C");
    });

    it("should support 'flowchart' keyword", async () => {
        const mermaid = "flowchart LR\n  A --> B";
        const doc = await mermaidToCSN(mermaid);
        expect(Object.keys(doc.nodes)).toHaveLength(2);
        expect(doc.canvas.direction).toBe("LR");
    });

    it("should handle edges without labels", async () => {
        const mermaid = "graph LR\n  A --> B";
        const doc = await mermaidToCSN(mermaid);
        const edge = Object.values(doc.edges)[0];
        expect(edge?.label).toBeUndefined();
    });

    it("should handle '-- text -->' label syntax", async () => {
        const mermaid = "graph LR\n  A -- request --> B";
        const doc = await mermaidToCSN(mermaid);
        const edge = Object.values(doc.edges)[0];
        expect(edge?.label).toBe("request");
    });

    it("should compute layout positions", async () => {
        const mermaid = "graph LR\n  A[A] --> B[B]\n  B --> C[C]";
        const doc = await mermaidToCSN(mermaid);

        // Positions should be non-zero and non-overlapping
        // Sort nodes by label to ensure order
        const nodes = Object.values(doc.nodes).sort((a, b) => a.label.localeCompare(b.label));

        expect(nodes).toHaveLength(3);
        expect(nodes[0]?.pos[0]).toBeLessThan(nodes[1]?.pos[0]!);
        expect(nodes[1]?.pos[0]).toBeLessThan(nodes[2]?.pos[0]!);

        expect(doc.canvas.bounds).toBeDefined();
        expect(doc.canvas.bounds![0]).toBeGreaterThan(0);
        expect(doc.canvas.bounds![1]).toBeGreaterThan(0);
    });

    it("should handle mixed definition and reference", async () => {
        const mermaid = "graph LR\n  A[User]\n  A --> B(API)";
        const doc = await mermaidToCSN(mermaid);

        expect(Object.keys(doc.nodes)).toHaveLength(2);
        expect(doc.nodes["A"]?.label).toBe("User");
        expect(doc.nodes["B"]?.label).toBe("API");
        expect(doc.nodes["B"]?.shape).toBe("rounded");
    });
});
