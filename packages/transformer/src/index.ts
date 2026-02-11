export {
  MERMAID_SHAPE_TO_CSN,
  CSN_SHAPE_TO_MERMAID,
  CSN_SHAPE_TO_EXCALIDRAW,
  EXCALIDRAW_TYPE_TO_CSN,
  CSN_COLOR_TO_EXCALIDRAW,
  CSN_STROKE_COLOR_TO_EXCALIDRAW,
  EXCALIDRAW_COLOR_TO_CSN,
  MERMAID_EDGE_TO_CSN,
  CSN_EDGE_STYLE_TO_EXCALIDRAW,
  EXCALIDRAW_STROKE_TO_CSN,
  CSN_EDGE_STYLE_TO_MERMAID,
} from "./mapping";
export type { ExcalidrawShapeMapping } from "./mapping";
export { csnToExcalidraw } from "./csn-to-excalidraw";
export type { CsnToExcalidrawOptions } from "./csn-to-excalidraw";
export { excalidrawToCSN } from "./excalidraw-to-csn";
export type { ExcalidrawSnapshot, ExcalidrawElement } from "./csn-to-excalidraw";
export { csnToMermaid } from "./csn-to-mermaid";
export { mermaidToCSN } from "./mermaid-to-csn";
export { layoutCSN } from "./layout";
export type { LayoutOptions } from "./layout";

// L2 Representation Rules
export { DEFAULT_RULES, applyRules, buildRuleContext } from "./rules/index";
export type { RepresentationRule, RuleContext } from "./rules/types";
export { elbowRouting } from "./rules/elbow-routing";
export { elbowLabels } from "./rules/elbow-labels";
export { endpointSeparation } from "./rules/endpoint-separation";

// Geometry utilities (useful for custom rules)
export {
  rectEdgePoint,
  nodeEdgePos,
  computeGroupBounds,
  computeBoundsFromNodes,
  findGapCorridors,
  longestSegmentMidpoint,
} from "./geometry";
export type { BoundingBox, GapCorridor } from "./geometry";
