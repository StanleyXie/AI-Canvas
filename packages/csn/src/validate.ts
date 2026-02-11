/**
 * CSN Document Validation
 *
 * Schema checks (required fields, correct types) + semantic checks
 * (dangling edge refs, dangling group refs).
 */

import type {
  CSNDocument,
  CSNNode,
  CSNEdge,
  CSNGroup,
  ValidationError,
  ValidationResult,
  NodeShape,
  EdgeStyle,
  SemanticColor,
  Direction,
} from "./types";

const VALID_SHAPES: readonly NodeShape[] = [
  "rectangle",
  "rounded",
  "diamond",
  "ellipse",
  "cylinder",
];
const VALID_EDGE_STYLES: readonly EdgeStyle[] = ["solid", "dashed", "dotted"];
const VALID_COLORS: readonly SemanticColor[] = [
  "blue",
  "green",
  "orange",
  "red",
  "purple",
  "gray",
];
const VALID_DIRECTIONS: readonly Direction[] = ["TD", "LR", "BT", "RL"];

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isStringRecord(v: unknown): v is Record<string, unknown> {
  if (!isObject(v)) return false;
  return Object.keys(v).every((k) => typeof k === "string");
}

function isTuple2Number(v: unknown): v is [number, number] {
  return (
    Array.isArray(v) &&
    v.length === 2 &&
    typeof v[0] === "number" &&
    typeof v[1] === "number"
  );
}

export function validateCSN(doc: unknown): ValidationResult {
  const errors: ValidationError[] = [];

  if (!isObject(doc)) {
    errors.push({
      path: "",
      message: "Document must be an object",
      code: "INVALID_TYPE",
    });
    return { valid: false, errors };
  }

  const d = doc as Record<string, unknown>;

  // version
  if (d["version"] !== "1.0") {
    errors.push({
      path: "version",
      message: 'version must be "1.0"',
      code: "INVALID_VALUE",
    });
  }

  // canvas
  if (!isObject(d["canvas"])) {
    errors.push({
      path: "canvas",
      message: "canvas must be an object",
      code: "MISSING_FIELD",
    });
  } else {
    const canvas = d["canvas"] as Record<string, unknown>;
    if (
      typeof canvas["direction"] !== "string" ||
      !VALID_DIRECTIONS.includes(canvas["direction"] as Direction)
    ) {
      errors.push({
        path: "canvas.direction",
        message: `direction must be one of: ${VALID_DIRECTIONS.join(", ")}`,
        code: "INVALID_VALUE",
      });
    }
    if (
      canvas["bounds"] !== undefined &&
      canvas["bounds"] !== null &&
      !isTuple2Number(canvas["bounds"])
    ) {
      errors.push({
        path: "canvas.bounds",
        message: "bounds must be [number, number]",
        code: "INVALID_TYPE",
      });
    }
  }

  // nodes
  if (!isStringRecord(d["nodes"])) {
    errors.push({
      path: "nodes",
      message: "nodes must be a Record<string, CSNNode>",
      code: "MISSING_FIELD",
    });
  } else {
    const nodes = d["nodes"] as Record<string, unknown>;
    for (const [id, raw] of Object.entries(nodes)) {
      validateNode(`nodes.${id}`, raw, errors);
    }
  }

  // edges
  if (!isStringRecord(d["edges"])) {
    errors.push({
      path: "edges",
      message: "edges must be a Record<string, CSNEdge>",
      code: "MISSING_FIELD",
    });
  }

  // Collect node IDs for reference checking
  const nodeIds = new Set(
    isStringRecord(d["nodes"]) ? Object.keys(d["nodes"] as Record<string, unknown>) : [],
  );

  // Validate edges with reference checks
  if (isStringRecord(d["edges"])) {
    const edges = d["edges"] as Record<string, unknown>;
    for (const [id, raw] of Object.entries(edges)) {
      validateEdge(`edges.${id}`, raw, nodeIds, errors);
    }
  }

  // groups (optional)
  if (d["groups"] !== undefined && d["groups"] !== null) {
    if (!isStringRecord(d["groups"])) {
      errors.push({
        path: "groups",
        message: "groups must be a Record<string, CSNGroup>",
        code: "INVALID_TYPE",
      });
    } else {
      const groups = d["groups"] as Record<string, unknown>;
      for (const [id, raw] of Object.entries(groups)) {
        validateGroup(`groups.${id}`, raw, nodeIds, errors);
      }
    }
  }

  // zOrder (optional)
  if (d["zOrder"] !== undefined && d["zOrder"] !== null) {
    if (
      !Array.isArray(d["zOrder"]) ||
      !d["zOrder"].every((v: unknown) => typeof v === "string")
    ) {
      errors.push({
        path: "zOrder",
        message: "zOrder must be string[]",
        code: "INVALID_TYPE",
      });
    }
  }

  return { valid: errors.length === 0, errors };
}

function validateNode(
  path: string,
  raw: unknown,
  errors: ValidationError[],
): void {
  if (!isObject(raw)) {
    errors.push({ path, message: "node must be an object", code: "INVALID_TYPE" });
    return;
  }
  const node = raw as Record<string, unknown>;

  if (typeof node["label"] !== "string") {
    errors.push({
      path: `${path}.label`,
      message: "label must be a string",
      code: "MISSING_FIELD",
    });
  }

  if (
    typeof node["shape"] !== "string" ||
    !VALID_SHAPES.includes(node["shape"] as NodeShape)
  ) {
    errors.push({
      path: `${path}.shape`,
      message: `shape must be one of: ${VALID_SHAPES.join(", ")}`,
      code: "INVALID_VALUE",
    });
  }

  if (!isTuple2Number(node["pos"])) {
    errors.push({
      path: `${path}.pos`,
      message: "pos must be [number, number]",
      code: "MISSING_FIELD",
    });
  }

  if (!isTuple2Number(node["size"])) {
    errors.push({
      path: `${path}.size`,
      message: "size must be [number, number]",
      code: "MISSING_FIELD",
    });
  }

  // semantic (optional)
  if (node["semantic"] !== undefined && node["semantic"] !== null) {
    if (!isObject(node["semantic"])) {
      errors.push({
        path: `${path}.semantic`,
        message: "semantic must be an object",
        code: "INVALID_TYPE",
      });
    } else {
      const sem = node["semantic"] as Record<string, unknown>;
      if (
        sem["color"] !== undefined &&
        sem["color"] !== null &&
        (typeof sem["color"] !== "string" ||
          !VALID_COLORS.includes(sem["color"] as SemanticColor))
      ) {
        errors.push({
          path: `${path}.semantic.color`,
          message: `color must be one of: ${VALID_COLORS.join(", ")}`,
          code: "INVALID_VALUE",
        });
      }
    }
  }
}

function validateEdge(
  path: string,
  raw: unknown,
  nodeIds: Set<string>,
  errors: ValidationError[],
): void {
  if (!isObject(raw)) {
    errors.push({ path, message: "edge must be an object", code: "INVALID_TYPE" });
    return;
  }
  const edge = raw as Record<string, unknown>;

  if (typeof edge["from"] !== "string") {
    errors.push({
      path: `${path}.from`,
      message: "from must be a string",
      code: "MISSING_FIELD",
    });
  } else if (!nodeIds.has(edge["from"] as string)) {
    errors.push({
      path: `${path}.from`,
      message: `node "${edge["from"]}" not found`,
      code: "DANGLING_REF",
    });
  }

  if (typeof edge["to"] !== "string") {
    errors.push({
      path: `${path}.to`,
      message: "to must be a string",
      code: "MISSING_FIELD",
    });
  } else if (!nodeIds.has(edge["to"] as string)) {
    errors.push({
      path: `${path}.to`,
      message: `node "${edge["to"]}" not found`,
      code: "DANGLING_REF",
    });
  }

  if (
    edge["style"] !== undefined &&
    edge["style"] !== null &&
    (typeof edge["style"] !== "string" ||
      !VALID_EDGE_STYLES.includes(edge["style"] as EdgeStyle))
  ) {
    errors.push({
      path: `${path}.style`,
      message: `style must be one of: ${VALID_EDGE_STYLES.join(", ")}`,
      code: "INVALID_VALUE",
    });
  }
}

function validateGroup(
  path: string,
  raw: unknown,
  nodeIds: Set<string>,
  errors: ValidationError[],
): void {
  if (!isObject(raw)) {
    errors.push({ path, message: "group must be an object", code: "INVALID_TYPE" });
    return;
  }
  const group = raw as Record<string, unknown>;

  if (
    !Array.isArray(group["contains"]) ||
    !group["contains"].every((v: unknown) => typeof v === "string")
  ) {
    errors.push({
      path: `${path}.contains`,
      message: "contains must be string[]",
      code: "MISSING_FIELD",
    });
  } else {
    for (const nodeId of group["contains"] as string[]) {
      if (!nodeIds.has(nodeId)) {
        errors.push({
          path: `${path}.contains`,
          message: `node "${nodeId}" not found`,
          code: "DANGLING_REF",
        });
      }
    }
  }
}
