import { describe, it, expect } from "vitest";
import {
  MERMAID_SHAPE_TO_CSN,
  CSN_SHAPE_TO_MERMAID,
  CSN_SHAPE_TO_EXCALIDRAW,
  EXCALIDRAW_TYPE_TO_CSN,
  CSN_COLOR_TO_EXCALIDRAW,
  EXCALIDRAW_COLOR_TO_CSN,
  MERMAID_EDGE_TO_CSN,
  CSN_EDGE_STYLE_TO_EXCALIDRAW,
  EXCALIDRAW_STROKE_TO_CSN,
  CSN_EDGE_STYLE_TO_MERMAID,
} from "../mapping";

describe("Shape Mappings", () => {
  it("should map all Mermaid shapes to valid CSN shapes", () => {
    const validCSNShapes = ["rectangle", "rounded", "diamond", "ellipse", "cylinder"];
    for (const [key, value] of Object.entries(MERMAID_SHAPE_TO_CSN)) {
      expect(validCSNShapes).toContain(value);
    }
  });

  it("should have reverse Mermaid mapping for all CSN shapes", () => {
    const csnShapes = ["rectangle", "rounded", "diamond", "ellipse", "cylinder"];
    for (const shape of csnShapes) {
      expect(CSN_SHAPE_TO_MERMAID[shape as keyof typeof CSN_SHAPE_TO_MERMAID]).toBeDefined();
    }
  });

  it("should have Excalidraw mapping for all CSN shapes", () => {
    const csnShapes = ["rectangle", "rounded", "diamond", "ellipse", "cylinder"];
    for (const shape of csnShapes) {
      expect(CSN_SHAPE_TO_EXCALIDRAW[shape as keyof typeof CSN_SHAPE_TO_EXCALIDRAW]).toBeDefined();
    }
  });

  it("should map common Excalidraw types back to CSN shapes", () => {
    expect(EXCALIDRAW_TYPE_TO_CSN["rectangle"]).toBe("rectangle");
    expect(EXCALIDRAW_TYPE_TO_CSN["diamond"]).toBe("diamond");
    expect(EXCALIDRAW_TYPE_TO_CSN["ellipse"]).toBe("ellipse");
  });
});

describe("Color Mappings", () => {
  it("should map all CSN colors to Excalidraw hex colors", () => {
    const csnColors = ["blue", "green", "orange", "red", "purple", "gray"];
    for (const color of csnColors) {
      expect(CSN_COLOR_TO_EXCALIDRAW[color as keyof typeof CSN_COLOR_TO_EXCALIDRAW]).toBeDefined();
    }
  });

  it("should round-trip CSN colors through Excalidraw", () => {
    const csnColors = ["blue", "green", "orange", "red", "purple", "gray"] as const;
    for (const csnColor of csnColors) {
      const excalidrawColor = CSN_COLOR_TO_EXCALIDRAW[csnColor];
      const backToCsn = EXCALIDRAW_COLOR_TO_CSN[excalidrawColor];
      expect(backToCsn).toBe(csnColor);
    }
  });
});

describe("Edge Style Mappings", () => {
  it("should map Mermaid edge types to CSN styles", () => {
    expect(MERMAID_EDGE_TO_CSN["arrow_point"]).toBe("solid");
    expect(MERMAID_EDGE_TO_CSN["dotted_point"]).toBe("dashed");
    expect(MERMAID_EDGE_TO_CSN["thick_point"]).toBe("solid");
  });

  it("should map all CSN edge styles to Excalidraw strokeStyles", () => {
    const styles = ["solid", "dashed", "dotted"] as const;
    for (const style of styles) {
      expect(CSN_EDGE_STYLE_TO_EXCALIDRAW[style]).toBeDefined();
    }
  });

  it("should round-trip CSN edge styles through Excalidraw", () => {
    const styles = ["solid", "dashed", "dotted"] as const;
    for (const style of styles) {
      const excalidrawStroke = CSN_EDGE_STYLE_TO_EXCALIDRAW[style];
      const backToCsn = EXCALIDRAW_STROKE_TO_CSN[excalidrawStroke];
      expect(backToCsn).toBe(style);
    }
  });

  it("should map CSN edge styles to Mermaid syntax", () => {
    expect(CSN_EDGE_STYLE_TO_MERMAID["solid"]).toBe("-->");
    expect(CSN_EDGE_STYLE_TO_MERMAID["dashed"]).toBe("-.->");
  });
});
