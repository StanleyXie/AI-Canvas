/**
 * Canvas Semantic Notation (CSN) v1.0 — MVP Type Definitions
 *
 * CSN is an intermediate JSON format (~20 tokens/node) that bridges
 * Mermaid (~5 tok/node) and Excalidraw (~100 tok/node).
 */

// ---------------------------------------------------------------------------
// Canvas
// ---------------------------------------------------------------------------

export type Direction = "TD" | "LR" | "BT" | "RL";

export interface CanvasConfig {
  direction: Direction;
  bounds?: [number, number];
}

// ---------------------------------------------------------------------------
// Nodes
// ---------------------------------------------------------------------------

export type NodeShape =
  | "rectangle"
  | "rounded"
  | "diamond"
  | "ellipse"
  | "cylinder";

export type SemanticColor =
  | "blue"
  | "green"
  | "orange"
  | "red"
  | "purple"
  | "gray";

export interface NodeSemantic {
  color?: SemanticColor;
  icon?: string;
  role?: string;
}

export interface CSNNode {
  label: string;
  shape: NodeShape;
  pos: [number, number];
  size: [number, number];
  semantic?: NodeSemantic;
}

// ---------------------------------------------------------------------------
// Edges
// ---------------------------------------------------------------------------

export type EdgeStyle = "solid" | "dashed" | "dotted";

export interface EdgeSemantic {
  type?: string;
}

export interface CSNEdge {
  from: string;
  to: string;
  label?: string;
  style?: EdgeStyle;
  semantic?: EdgeSemantic;
}

// ---------------------------------------------------------------------------
// Groups
// ---------------------------------------------------------------------------

export interface GroupSemantic {
  color?: SemanticColor;
}

export interface CSNGroup {
  label?: string;
  contains: string[];
  pos?: [number, number];
  size?: [number, number];
  semantic?: GroupSemantic;
}

// ---------------------------------------------------------------------------
// Document
// ---------------------------------------------------------------------------

export interface CSNDocument {
  version: "1.0";
  canvas: CanvasConfig;
  nodes: Record<string, CSNNode>;
  edges: Record<string, CSNEdge>;
  groups?: Record<string, CSNGroup>;
  zOrder?: string[];
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export interface ValidationError {
  path: string;
  message: string;
  code: "MISSING_FIELD" | "INVALID_TYPE" | "INVALID_VALUE" | "DANGLING_REF";
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}
