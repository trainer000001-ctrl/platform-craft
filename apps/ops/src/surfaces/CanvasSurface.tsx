import React, { Component, Suspense, useEffect, useState } from 'react';
import type {
  AiAgentDto,
  EngineeringProviderDto,
  OrganizationDto,
  WorkflowDto,
} from '@craft/contract';
import { ALL_CORPUS_ENTRIES, DIVINE_ONTOLOGY_NODES } from '@craft/divine-corpus';
import { EmptyState, SkeletonRows } from '@craft/ui';
import type { CanvasSpatialNodeData } from '@craft/canvas';
import { apiClient } from '../lib/apiClient';
import type { CanvasLens } from '../lib/workspaceRoute';

const LazyCraftCanvasViewport = React.lazy(() =>
  import('@craft/canvas').then((mod) => ({ default: mod.CraftCanvasViewport })),
);

interface CanvasErrorBoundaryState {
  error: Error | null;
}

class CanvasErrorBoundary extends Component<
  { children: React.ReactNode; onReset: () => void },
  CanvasErrorBoundaryState
> {
  state: CanvasErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): CanvasErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <EmptyState
          title="Canvas Spatial Engine Interrupted"
          description={this.state.error.message}
          actionLabel="Reload Canvas"
          onAction={() => {
            this.setState({ error: null });
            this.props.onReset();
          }}
        />
      );
    }
    return this.props.children;
  }
}

export interface CanvasSurfaceProps {
  lens: CanvasLens;
  onChangeLens: (lens: CanvasLens) => void;
  organization: OrganizationDto;
  workflows: WorkflowDto[];
  agents: AiAgentDto[];
  engineeringProviders: EngineeringProviderDto[];
  selectedNodeId?: string | null;
  onSelectNode: (node: CanvasSpatialNodeData) => void;
}

export const CanvasSurface: React.FC<CanvasSurfaceProps> = ({
  lens,
  onChangeLens,
  organization,
  workflows,
  agents,
  engineeringProviders,
  selectedNodeId,
  onSelectNode,
}) => {
  const [workflowSteps, setWorkflowSteps] = useState<Array<Record<string, unknown>>>([]);
  const [orgUnits, setOrgUnits] = useState<Array<Record<string, unknown>>>([]);
  const [accounts, setAccounts] = useState<Array<Record<string, unknown>>>([]);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [stepsRes, unitsRes, accRes] = await Promise.all([
          apiClient.webSearchRead('workflow.pipeline.step', { limit: 100 }),
          apiClient.webSearchRead('organization.unit', { limit: 100 }),
          apiClient.webSearchRead('relationships.account', { limit: 100 }),
        ]);
        if (cancelled) return;
        setWorkflowSteps(stepsRes.records);
        setOrgUnits(unitsRes.records);
        setAccounts(accRes.records);
      } catch {
        // Keep available dashboard snapshot data if optional secondary queries fail
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [organization.id, reloadNonce]);

  return (
    <CanvasErrorBoundary onReset={() => setReloadNonce((n) => n + 1)}>
      <Suspense fallback={<SkeletonRows rows={7} />}>
        <LazyCraftCanvasViewport
          lens={lens}
          onChangeLens={onChangeLens}
          organization={organization}
          workflows={workflows}
          workflowSteps={workflowSteps}
          agents={agents}
          engineeringProviders={engineeringProviders}
          orgUnits={orgUnits}
          accounts={accounts}
          corpusEntries={ALL_CORPUS_ENTRIES}
          ontologyNodes={DIVINE_ONTOLOGY_NODES}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
      </Suspense>
    </CanvasErrorBoundary>
  );
};
