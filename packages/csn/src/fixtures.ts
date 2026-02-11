/**
 * CSN Factory Helpers & Test Fixtures
 *
 * Reusable test data for all downstream packages.
 */

import type { CSNDocument, CSNNode, CSNEdge, CSNGroup } from "./types";

// ---------------------------------------------------------------------------
// Factory Helpers
// ---------------------------------------------------------------------------

export function createNode(overrides: Partial<CSNNode> = {}): CSNNode {
  return {
    label: "Node",
    shape: "rectangle",
    pos: [0, 0],
    size: [120, 60],
    ...overrides,
  };
}

export function createEdge(
  from: string,
  to: string,
  overrides: Partial<Omit<CSNEdge, "from" | "to">> = {},
): CSNEdge {
  return {
    from,
    to,
    style: "solid",
    ...overrides,
  };
}

export function createDocument(
  overrides: Partial<Omit<CSNDocument, "version">> = {},
): CSNDocument {
  return {
    version: "1.0",
    canvas: { direction: "LR" },
    nodes: {},
    edges: {},
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Named Fixtures
// ---------------------------------------------------------------------------

/**
 * Simple 3-node linear flow: A --> B --> C
 *
 * ```
 * [User] --> [API Gateway] --> [Database]
 * ```
 */
export const SIMPLE_3_NODE: CSNDocument = {
  version: "1.0",
  canvas: { direction: "LR", bounds: [700, 200] },
  nodes: {
    user: {
      label: "User",
      shape: "rectangle",
      pos: [50, 70],
      size: [120, 60],
      semantic: { color: "blue", role: "actor" },
    },
    api: {
      label: "API Gateway",
      shape: "rounded",
      pos: [250, 70],
      size: [140, 60],
      semantic: { color: "green", role: "service" },
    },
    db: {
      label: "Database",
      shape: "cylinder",
      pos: [470, 60],
      size: [100, 80],
      semantic: { color: "orange", role: "storage" },
    },
  },
  edges: {
    e1: { from: "user", to: "api", label: "REST", style: "solid" },
    e2: { from: "api", to: "db", label: "query", style: "solid" },
  },
};

/**
 * Diamond flow: A --> B, A --> C, B --> D, C --> D
 *
 * ```
 *        [B: Process]
 *       /             \
 * [A: Start]       [D: End]
 *       \             /
 *        [C: Validate]
 * ```
 */
export const DIAMOND_FLOW: CSNDocument = {
  version: "1.0",
  canvas: { direction: "LR", bounds: [700, 300] },
  nodes: {
    start: {
      label: "Start",
      shape: "rounded",
      pos: [50, 120],
      size: [100, 60],
      semantic: { color: "green" },
    },
    process: {
      label: "Process",
      shape: "rectangle",
      pos: [250, 30],
      size: [120, 60],
      semantic: { color: "blue" },
    },
    validate: {
      label: "Validate",
      shape: "diamond",
      pos: [250, 200],
      size: [120, 60],
      semantic: { color: "purple" },
    },
    end: {
      label: "End",
      shape: "rounded",
      pos: [470, 120],
      size: [100, 60],
      semantic: { color: "red" },
    },
  },
  edges: {
    e1: { from: "start", to: "process", style: "solid" },
    e2: { from: "start", to: "validate", style: "solid" },
    e3: { from: "process", to: "end", style: "solid" },
    e4: { from: "validate", to: "end", label: "ok", style: "dashed" },
  },
};

/**
 * Grouped architecture with a subgraph.
 *
 * ```
 * [User] --> | Backend Services      |
 *            | [API] --> [DB]        |
 *            | [API] --> [Cache]     |
 * ```
 */
export const GROUPED_ARCHITECTURE: CSNDocument = {
  version: "1.0",
  canvas: { direction: "LR", bounds: [800, 300] },
  nodes: {
    user: {
      label: "User",
      shape: "rectangle",
      pos: [50, 100],
      size: [100, 60],
      semantic: { color: "blue", role: "actor" },
    },
    api: {
      label: "API",
      shape: "rounded",
      pos: [280, 60],
      size: [120, 60],
      semantic: { color: "green", role: "service" },
    },
    db: {
      label: "Database",
      shape: "cylinder",
      pos: [480, 30],
      size: [100, 80],
      semantic: { color: "orange", role: "storage" },
    },
    cache: {
      label: "Cache",
      shape: "rounded",
      pos: [480, 150],
      size: [100, 60],
      semantic: { color: "purple", role: "cache" },
    },
  },
  edges: {
    e1: { from: "user", to: "api", label: "request", style: "solid" },
    e2: { from: "api", to: "db", label: "query", style: "solid" },
    e3: { from: "api", to: "cache", label: "get/set", style: "dashed" },
  },
  groups: {
    backend: {
      label: "Backend Services",
      contains: ["api", "db", "cache"],
      pos: [240, 10],
      size: [380, 230],
    },
  },
};
