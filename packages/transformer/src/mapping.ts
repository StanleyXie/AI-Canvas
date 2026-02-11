/**
 * Central mapping tables for format conversion between Mermaid, CSN, and Excalidraw.
 */

import type { NodeShape, EdgeStyle, SemanticColor } from "@canvas/csn";

// ---------------------------------------------------------------------------
// Mermaid shape syntax → CSN shape
// ---------------------------------------------------------------------------
// Mermaid uses bracket-style syntax for different node shapes.
// The keys here represent the "wrapper" characters.

export const MERMAID_SHAPE_TO_CSN: Record<string, NodeShape> = {
  rect: "rectangle", // [text]
  rounded: "rounded", // (text)
  diamond: "diamond", // {text}
  circle: "ellipse", // ((text))
  cylinder: "cylinder", // [(text)]
  subroutine: "rectangle", // [[text]] — map to rectangle for MVP
  hexagon: "rectangle", // {{text}} — map to rectangle for MVP
};

// ---------------------------------------------------------------------------
// CSN shape → Mermaid shape syntax wrappers
// ---------------------------------------------------------------------------

export const CSN_SHAPE_TO_MERMAID: Record<NodeShape, [string, string]> = {
  rectangle: ["[", "]"],
  rounded: ["(", ")"],
  diamond: ["{", "}"],
  ellipse: ["((", "))"],
  cylinder: ["[(", ")]"],
};

// ---------------------------------------------------------------------------
// CSN shape → Excalidraw element type
// ---------------------------------------------------------------------------

export interface ExcalidrawShapeMapping {
  type: string;
  /** Excalidraw roundness config. { type: 3 } for rounded corners, null for sharp. */
  roundness: { type: number } | null;
}

export const CSN_SHAPE_TO_EXCALIDRAW: Record<NodeShape, ExcalidrawShapeMapping> = {
  rectangle: { type: "rectangle", roundness: null },
  rounded: { type: "rectangle", roundness: { type: 3 } },
  diamond: { type: "diamond", roundness: null },
  ellipse: { type: "ellipse", roundness: null },
  cylinder: { type: "rectangle", roundness: null }, // Excalidraw has no native cylinder
};

// ---------------------------------------------------------------------------
// Excalidraw element type → CSN shape (reverse)
// ---------------------------------------------------------------------------
// Note: "rounded" vs "rectangle" is distinguished by checking roundness in the
// reverse transformer, not by element type alone.

export const EXCALIDRAW_TYPE_TO_CSN: Record<string, NodeShape> = {
  rectangle: "rectangle",
  diamond: "diamond",
  ellipse: "ellipse",
};

// ---------------------------------------------------------------------------
// CSN semantic color → Excalidraw background color (hex)
// ---------------------------------------------------------------------------

export const CSN_COLOR_TO_EXCALIDRAW: Record<SemanticColor, string> = {
  blue: "#a5d8ff",
  green: "#b2f2bb",
  orange: "#ffd8a8",
  red: "#ffc9c9",
  purple: "#d0bfff",
  gray: "#dee2e6",
};

// ---------------------------------------------------------------------------
// CSN semantic color → Excalidraw stroke color (hex)
// ---------------------------------------------------------------------------

export const CSN_STROKE_COLOR_TO_EXCALIDRAW: Record<SemanticColor, string> = {
  blue: "#1971c2",
  green: "#2f9e44",
  orange: "#e8590c",
  red: "#e03131",
  purple: "#7048e8",
  gray: "#495057",
};

// ---------------------------------------------------------------------------
// Excalidraw color → CSN semantic color (reverse)
// ---------------------------------------------------------------------------

export const EXCALIDRAW_COLOR_TO_CSN: Record<string, SemanticColor> = {
  "#a5d8ff": "blue",
  "#1971c2": "blue",
  "#b2f2bb": "green",
  "#2f9e44": "green",
  "#ffd8a8": "orange",
  "#e8590c": "orange",
  "#ffc9c9": "red",
  "#e03131": "red",
  "#d0bfff": "purple",
  "#7048e8": "purple",
  "#dee2e6": "gray",
  "#495057": "gray",
  "#1e1e1e": "gray",
  transparent: "gray",
};

// ---------------------------------------------------------------------------
// Mermaid edge syntax → CSN edge style
// ---------------------------------------------------------------------------
// Mermaid edge types and their visual meaning.

export const MERMAID_EDGE_TO_CSN: Record<string, EdgeStyle> = {
  arrow_point: "solid", // -->
  arrow_open: "solid", // ---
  arrow_cross: "solid", // --x
  arrow_circle: "solid", // --o
  double_arrow_point: "solid", // <-->
  dotted_point: "dashed", // -.->
  dotted_open: "dashed", // -.-
  dotted_cross: "dashed", // -.-x
  thick_point: "solid", // ==>
  thick_open: "solid", // ===
};

// ---------------------------------------------------------------------------
// CSN edge style → Excalidraw strokeStyle
// ---------------------------------------------------------------------------

export const CSN_EDGE_STYLE_TO_EXCALIDRAW: Record<EdgeStyle, string> = {
  solid: "solid",
  dashed: "dashed",
  dotted: "dotted",
};

// ---------------------------------------------------------------------------
// Excalidraw strokeStyle → CSN edge style (reverse)
// ---------------------------------------------------------------------------

export const EXCALIDRAW_STROKE_TO_CSN: Record<string, EdgeStyle> = {
  solid: "solid",
  dashed: "dashed",
  dotted: "dotted",
};

// ---------------------------------------------------------------------------
// CSN edge style → Mermaid arrow syntax
// ---------------------------------------------------------------------------

export const CSN_EDGE_STYLE_TO_MERMAID: Record<EdgeStyle, string> = {
  solid: "-->",
  dashed: "-.->",
  dotted: "-.->", // Mermaid has no distinct dotted — use dashed
};
