/**
 * Layout Engine — ELK-based auto-layout for CSN documents.
 *
 * Takes a CSNDocument with placeholder positions and computes
 * proper node/group coordinates using the Eclipse Layout Kernel (ELK).
 */

import type { CSNDocument } from "@canvas/csn";
import ELK, { type ElkNode, type ElkExtendedEdge } from "elkjs/lib/elk.bundled.js";

const elk = new ELK();

const DEFAULT_WIDTH = 120;
const DEFAULT_HEIGHT = 60;

export interface LayoutOptions {
  nodesep?: number;
  ranksep?: number;
}

/**
 * Compute layout positions for all nodes in a CSN document using ELK.
 *
 * ELK returns top-left coordinates relative to the parent, which matches
 * the CSN `pos` field expectation (mostly).
 */
export async function layoutCSN(doc: CSNDocument, options?: LayoutOptions): Promise<CSNDocument> {
  // 1. Convert CSN to ELK Graph
  const elkNodes: ElkNode[] = [];
  const elkEdges: ElkExtendedEdge[] = [];

  // Map to track hierarchy
  const groupChildren: Record<string, string[]> = {};
  if (doc.groups) {
    for (const [groupId, group] of Object.entries(doc.groups)) {
      groupChildren[groupId] = group.contains;
    }
  }

  // Helper to check if a node is inside any group
  const isChild = (nodeId: string) => {
    return Object.values(groupChildren).some(children => children.includes(nodeId));
  }

  // Create Node definitions
  const createElkNode = (id: string, width: number, height: number, children?: ElkNode[]): ElkNode => ({
    id,
    width,
    height,
    children,
    layoutOptions: children ? {
      'elk.padding': '[top=40,left=20,bottom=20,right=20]',
      'elk.spacing.nodeNode': String(options?.nodesep ?? 50)
    } : undefined
  });

  // Add top-level nodes (not in any group)
  for (const [id, node] of Object.entries(doc.nodes)) {
    if (!isChild(id)) {
      elkNodes.push(createElkNode(id, node.size[0] || DEFAULT_WIDTH, node.size[1] || DEFAULT_HEIGHT));
    }
  }

  // Handle Groups and their children
  if (doc.groups) {
    for (const [groupId, group] of Object.entries(doc.groups)) {
      const children: ElkNode[] = [];
      for (const childId of group.contains) {
        if (doc.nodes[childId]) {
          const n = doc.nodes[childId];
          children.push(createElkNode(childId, n.size[0] || DEFAULT_WIDTH, n.size[1] || DEFAULT_HEIGHT));
        }
      }
      elkNodes.push(createElkNode(groupId, 0, 0, children)); // Groups auto-size
    }
  }

  // Add Edges
  for (const [id, edge] of Object.entries(doc.edges)) {
    elkEdges.push({
      id,
      sources: [edge.from],
      targets: [edge.to]
    });
  }

  // 2. Run Layout
  const graph: ElkNode = {
    id: "root",
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': doc.canvas.direction === 'TD' ? 'DOWN' : 'RIGHT',
      'elk.spacing.nodeNode': String(options?.nodesep ?? 50),
      'elk.layered.spacing.nodeNodeBetweenLayers': String(options?.ranksep ?? 80),
      'elk.hierarchyHandling': 'INCLUDE_CHILDREN'
    },
    children: elkNodes,
    edges: elkEdges
  };

  const layoutedGraph = await elk.layout(graph);

  // 3. Map back to CSN
  const newNodes: CSNDocument["nodes"] = { ...doc.nodes };
  const newGroups: CSNDocument["groups"] = doc.groups ? { ...doc.groups } : undefined;

  // Helper to apply positions recursively
  const applyPositions = (nodes: ElkNode[], parentX = 0, parentY = 0) => {
    for (const node of nodes) {
      const x = (node.x ?? 0) + parentX;
      const y = (node.y ?? 0) + parentY;

      if (newNodes[node.id]) {
        newNodes[node.id] = {
          ...newNodes[node.id],
          pos: [Math.round(x), Math.round(y)],
          size: [Math.round(node.width ?? DEFAULT_WIDTH), Math.round(node.height ?? DEFAULT_HEIGHT)]
        };
      } else if (newGroups && newGroups[node.id]) {
        newGroups[node.id] = {
          ...newGroups[node.id],
          pos: [Math.round(x), Math.round(y)],
          size: [Math.round(node.width ?? 0), Math.round(node.height ?? 0)]
        };
      }

      if (node.children) {
        // For groups, ELK coordinates for children are relative to the group
        // But CSN expects absolute coordinates (or at least consistent ones). 
        // We typically use absolute for visualizers. 
        // Let's stick to absolute for now.
        // Wait, current CSN spec implies top-left. 
        // If we use absolute, we add parentX/Y.
        applyPositions(node.children, x, y);
      }
    }
  };

  if (layoutedGraph.children) {
    applyPositions(layoutedGraph.children);
  }

  return {
    ...doc,
    canvas: {
      ...doc.canvas,
      bounds: [Math.round(layoutedGraph.width ?? 0), Math.round(layoutedGraph.height ?? 0)]
    },
    nodes: newNodes,
    ...(newGroups ? { groups: newGroups } : {})
  };
}
