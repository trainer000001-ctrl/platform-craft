import ELK from 'elkjs/lib/elk.bundled.js';
import type { Edge, Node } from '@xyflow/react';
import type {
  CanvasGraphBlueprint,
  CanvasSpatialEdgeData,
  CanvasSpatialNodeData,
} from './types';

const elk = new ELK();

export interface LaidOutCanvasGraph {
  nodes: Node<CanvasSpatialNodeData>[];
  edges: Edge<CanvasSpatialEdgeData>[];
}

function buildFallbackPositions(
  blueprint: CanvasGraphBlueprint,
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();
  const cols = blueprint.direction === 'DOWN' ? 3 : 4;
  blueprint.nodes.forEach((n, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    positions.set(n.id, {
      x: col * 300,
      y: row * 150,
    });
  });
  return positions;
}

/**
 * Computes deterministic node coordinates using elkjs layered/stress layout.
 * Falls back cleanly to a structured grid if the environment blocks worker timers.
 */
export async function computeElkCanvasLayout(
  blueprint: CanvasGraphBlueprint,
): Promise<LaidOutCanvasGraph> {
  if (blueprint.nodes.length === 0) {
    return { nodes: [], edges: [] };
  }

  let positions = new Map<string, { x: number; y: number }>();

  try {
    const graph = await elk.layout({
      id: `craft-canvas-${blueprint.lens}`,
      layoutOptions: {
        'elk.algorithm': blueprint.algorithm === 'stress' ? 'stress' : 'layered',
        'elk.direction': blueprint.direction,
        'elk.spacing.nodeNode': '48',
        'elk.layered.spacing.nodeNodeBetweenLayers': '92',
        'elk.layered.spacing.edgeNodeBetweenLayers': '36',
        'elk.edgeRouting': 'ORTHOGONAL',
      },
      children: blueprint.nodes.map((n) => ({
        id: n.id,
        width: n.data.width || 240,
        height: n.data.height || 96,
      })),
      edges: blueprint.edges.map((e) => ({
        id: e.id,
        sources: [e.source],
        targets: [e.target],
      })),
    });

    for (const child of graph.children ?? []) {
      positions.set(child.id, {
        x: Math.round(child.x ?? 0),
        y: Math.round(child.y ?? 0),
      });
    }
  } catch {
    positions = buildFallbackPositions(blueprint);
  }

  const fallback = buildFallbackPositions(blueprint);
  const nodes: Node<CanvasSpatialNodeData>[] = blueprint.nodes.map((n) => ({
    id: n.id,
    type: 'craftSpatial',
    position: positions.get(n.id) ?? fallback.get(n.id) ?? { x: 0, y: 0 },
    data: n.data,
  }));

  const edges: Edge<CanvasSpatialEdgeData>[] = blueprint.edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label,
    animated: Boolean(e.animated),
    data: e.data,
    style: {
      stroke: 'var(--craft-border-strong)',
      strokeWidth: 1.5,
      strokeDasharray: e.data?.dashed ? '5 4' : undefined,
    },
    labelStyle: {
      fill: 'var(--craft-text-secondary)',
      fontSize: 10,
      fontFamily: 'var(--craft-font-mono)',
    },
    labelBgStyle: {
      fill: 'var(--craft-surface-base)',
      fillOpacity: 0.92,
    },
  }));

  return { nodes, edges };
}
