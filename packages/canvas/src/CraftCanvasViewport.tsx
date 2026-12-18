import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
  type Viewport,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type {
  AiAgentDto,
  CorpusEntryDto,
  EngineeringProviderDto,
  OntologyNodeDto,
  OrganizationDto,
  WorkflowDto,
} from '@craft/contract';
import {
  buildAgentTopologyGraph,
  buildOntologyGraph,
  buildOrgHierarchyGraph,
  buildWorkflowDagGraph,
} from './adapters';
import { CanvasLensBar } from './CanvasLensBar';
import { computeElkCanvasLayout } from './ElkAutoLayoutController';
import type {
  CanvasAccent,
  CanvasGraphBlueprint,
  CanvasLensId,
  CanvasSpatialEdgeData,
  CanvasSpatialNodeData,
  SemanticZoomTier,
} from './types';

export interface CraftCanvasViewportProps {
  lens: CanvasLensId;
  onChangeLens: (lens: CanvasLensId) => void;
  organization: OrganizationDto;
  workflows: WorkflowDto[];
  workflowSteps?: Array<Record<string, unknown>>;
  agents: AiAgentDto[];
  engineeringProviders: EngineeringProviderDto[];
  orgUnits?: Array<Record<string, unknown>>;
  accounts?: Array<Record<string, unknown>>;
  corpusEntries: readonly CorpusEntryDto[];
  ontologyNodes: readonly OntologyNodeDto[];
  selectedNodeId?: string | null;
  onSelectNode: (node: CanvasSpatialNodeData) => void;
}

const ACCENT_BORDER_CLASS: Record<CanvasAccent, string> = {
  primary: 'border-[color:var(--craft-accent-primary)]/70',
  telemetry: 'border-[color:var(--craft-accent-telemetry)]/70',
  positive: 'border-[color:var(--craft-accent-positive)]/70',
  warning: 'border-[color:var(--craft-accent-warning)]/70',
  critical: 'border-[color:var(--craft-accent-critical)]/70',
  violet: 'border-[color:var(--craft-accent-violet)]/70',
};

const ACCENT_TEXT_CLASS: Record<CanvasAccent, string> = {
  primary: 'text-[var(--craft-accent-primary)]',
  telemetry: 'text-[var(--craft-accent-telemetry)]',
  positive: 'text-[var(--craft-accent-positive)]',
  warning: 'text-[var(--craft-accent-warning)]',
  critical: 'text-[var(--craft-accent-critical)]',
  violet: 'text-[var(--craft-accent-violet)]',
};

const ACCENT_DOT_CLASS: Record<CanvasAccent, string> = {
  primary: 'bg-[var(--craft-accent-primary)]',
  telemetry: 'bg-[var(--craft-accent-telemetry)]',
  positive: 'bg-[var(--craft-accent-positive)]',
  warning: 'bg-[var(--craft-accent-warning)]',
  critical: 'bg-[var(--craft-accent-critical)]',
  violet: 'bg-[var(--craft-accent-violet)]',
};

function resolveZoomTier(zoom: number): SemanticZoomTier {
  if (zoom < 0.6) return 'macro';
  if (zoom > 1.1) return 'detail';
  return 'standard';
}

const ZoomContext = React.createContext<SemanticZoomTier>('standard');

const CraftSpatialNode: React.FC<NodeProps<Node<CanvasSpatialNodeData>>> = ({
  data,
  selected,
}) => {
  const zoomTier = React.useContext(ZoomContext);
  const highlighted = Boolean(data.highlighted);
  const borderClass =
    selected || highlighted
      ? 'border-[color:var(--craft-accent-primary)] ring-1 ring-[color:var(--craft-accent-primary)]'
      : ACCENT_BORDER_CLASS[data.accent];

  return (
    <div
      style={{ width: data.width, minHeight: data.height }}
      className={`rounded-lg border bg-[var(--craft-surface-elevated)] px-3 py-2.5 text-left shadow-sm transition-colors ${borderClass}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2 !h-2 !border !border-[color:var(--craft-border-strong)] !bg-[var(--craft-surface-interactive)]"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!w-2 !h-2 !border !border-[color:var(--craft-border-strong)] !bg-[var(--craft-accent-telemetry)]"
      />

      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${ACCENT_DOT_CLASS[data.accent]}`}
            aria-hidden="true"
          />
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--craft-text-muted)] truncate">
            {data.category}
          </span>
        </span>
        {data.status && (
          <span
            className={`font-mono text-[10px] font-semibold shrink-0 ${ACCENT_TEXT_CLASS[data.accent]}`}
          >
            {data.status}
          </span>
        )}
      </div>

      <div className="font-[var(--craft-font-display)] font-bold text-xs text-[var(--craft-text-primary)] leading-snug truncate">
        {data.title}
      </div>

      {zoomTier !== 'macro' && (
        <div className="text-[11px] text-[var(--craft-text-secondary)] truncate mt-0.5">
          {data.subtitle}
        </div>
      )}

      {data.metric && (
        <div
          className={`font-mono text-[10px] font-semibold mt-1.5 truncate ${ACCENT_TEXT_CLASS[data.accent]}`}
        >
          {data.metric}
        </div>
      )}

      {zoomTier === 'detail' && (data.tags?.length || data.controls?.length || data.model) && (
        <div className="mt-2 pt-1.5 border-t border-[color:var(--craft-border-subtle)] flex flex-wrap gap-1">
          {data.model && (
            <span className="px-1.5 py-0.5 rounded bg-[var(--craft-surface-base)] border border-[color:var(--craft-border-subtle)] font-mono text-[9px] text-[var(--craft-text-secondary)]">
              {data.model}
            </span>
          )}
          {(data.tags ?? data.controls ?? []).slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="px-1.5 py-0.5 rounded bg-[var(--craft-surface-base)] border border-[color:var(--craft-border-subtle)] font-mono text-[9px] text-[var(--craft-accent-telemetry)] truncate max-w-[110px]"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

const NODE_TYPES: NodeTypes = {
  craftSpatial: CraftSpatialNode,
};

export const CraftCanvasViewport: React.FC<CraftCanvasViewportProps> = ({
  lens,
  onChangeLens,
  organization,
  workflows,
  workflowSteps = [],
  agents,
  engineeringProviders,
  orgUnits = [],
  accounts = [],
  corpusEntries,
  ontologyNodes,
  selectedNodeId,
  onSelectNode,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [zoomValue, setZoomValue] = useState(0.95);
  const [layoutNonce, setLayoutNonce] = useState(0);
  const [layoutPending, setLayoutPending] = useState(false);
  const [nodes, setNodes] = useState<Node<CanvasSpatialNodeData>[]>([]);
  const [edges, setEdges] = useState<Edge<CanvasSpatialEdgeData>[]>([]);

  const blueprint: CanvasGraphBlueprint = useMemo(() => {
    switch (lens) {
      case 'workflow':
        return buildWorkflowDagGraph(workflows, workflowSteps);
      case 'agent':
        return buildAgentTopologyGraph(agents, engineeringProviders);
      case 'ontology':
        return buildOntologyGraph(corpusEntries, ontologyNodes);
      case 'org':
      default:
        return buildOrgHierarchyGraph(organization, orgUnits, accounts);
    }
  }, [
    lens,
    workflows,
    workflowSteps,
    agents,
    engineeringProviders,
    corpusEntries,
    ontologyNodes,
    organization,
    orgUnits,
    accounts,
  ]);

  useEffect(() => {
    let cancelled = false;
    setLayoutPending(true);
    computeElkCanvasLayout(blueprint)
      .then((res) => {
        if (!cancelled) {
          setNodes(res.nodes);
          setEdges(res.edges);
        }
      })
      .finally(() => {
        if (!cancelled) setLayoutPending(false);
      });
    return () => {
      cancelled = true;
    };
  }, [blueprint, layoutNonce]);

  const decoratedNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return nodes.map((n) => {
      const matches =
        q.length > 0 &&
        `${n.data.title} ${n.data.subtitle} ${n.data.category} ${n.data.model ?? ''} ${n.data.nodeId}`
          .toLowerCase()
          .includes(q);
      return {
        ...n,
        selected: selectedNodeId === n.id,
        data: {
          ...n.data,
          highlighted: matches,
        },
      };
    });
  }, [nodes, searchQuery, selectedNodeId]);

  const handleViewportChange = useCallback((vp: Viewport) => {
    setZoomValue(vp.zoom);
  }, []);

  const zoomTier = resolveZoomTier(zoomValue);

  return (
    <div className="space-y-3">
      <CanvasLensBar
        lens={lens}
        onChangeLens={onChangeLens}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        zoomTier={zoomTier}
        zoomValue={zoomValue}
        nodeCount={nodes.length}
        edgeCount={edges.length}
        layoutPending={layoutPending}
        onRelayout={() => setLayoutNonce((n) => n + 1)}
      />

      <ZoomContext.Provider value={zoomTier}>
        <div
          aria-label={`Interactive ${lens} spatial graph`}
          style={{ width: '100%', height: 560 }}
          className="h-[560px] w-full rounded-lg border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-base)] overflow-hidden relative"
        >
          <ReactFlow
            className="dark"
            nodes={decoratedNodes}
            edges={edges}
            nodeTypes={NODE_TYPES}
            fitView
            fitViewOptions={{ padding: 0.18 }}
            minZoom={0.25}
            maxZoom={2}
            onMoveEnd={(_ev, vp) => handleViewportChange(vp)}
            onNodeClick={(_ev, node) => onSelectNode(node.data)}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={20}
              size={1}
              color="var(--craft-border-subtle)"
            />
            <Controls
              showInteractive={false}
              className="!bg-[var(--craft-surface-elevated)] !border !border-[color:var(--craft-border-default)] !rounded"
            />
            <MiniMap
              pannable
              zoomable
              className="!bg-[var(--craft-surface-elevated)] !border !border-[color:var(--craft-border-default)] !rounded"
              nodeColor="var(--craft-accent-telemetry)"
              maskColor="rgba(7, 9, 14, 0.72)"
            />
          </ReactFlow>
        </div>
      </ZoomContext.Provider>
    </div>
  );
};

export default CraftCanvasViewport;
