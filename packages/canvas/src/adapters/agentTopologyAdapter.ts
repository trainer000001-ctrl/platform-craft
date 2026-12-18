import type { AiAgentDto, EngineeringProviderDto } from '@craft/contract';
import type {
  CanvasAccent,
  CanvasEdgeBlueprint,
  CanvasGraphBlueprint,
  CanvasNodeBlueprint,
} from '../types';

export const ALLOWED_AGENT_TARGET_MODELS: ReadonlyArray<{
  model: string;
  label: string;
  departmentHints: string[];
}> = [
  {
    model: 'finance.invoice',
    label: 'Financial OS (finance.invoice)',
    departmentHints: ['finance', 'executive'],
  },
  {
    model: 'workflow.pipeline',
    label: 'Workflow OS (workflow.pipeline)',
    departmentHints: ['engineering', 'operations', 'executive'],
  },
  {
    model: 'operations.resource',
    label: 'Resource OS (operations.resource)',
    departmentHints: ['operations', 'engineering'],
  },
  {
    model: 'relationships.account',
    label: 'Relationship OS (relationships.account)',
    departmentHints: ['sales', 'growth', 'executive'],
  },
];

function accentForAgent(accent: AiAgentDto['accent']): CanvasAccent {
  if (accent === 'amber') return 'warning';
  if (accent === 'emerald') return 'positive';
  if (accent === 'magenta') return 'critical';
  if (accent === 'cyan' || accent === 'blue') return 'telemetry';
  return 'primary';
}

/**
 * Pure projection of engineering providers, autonomous AI agents,
 * the Divine Corpus Runtime Gate, and allowed ORM target models.
 */
export function buildAgentTopologyGraph(
  agents: AiAgentDto[],
  providers: EngineeringProviderDto[],
): CanvasGraphBlueprint {
  const nodes: CanvasNodeBlueprint[] = [];
  const edges: CanvasEdgeBlueprint[] = [];

  const activeProviders = providers.filter((p) => p.active);
  const providerList = activeProviders.length > 0 ? activeProviders : providers.slice(0, 2);

  for (const prov of providerList) {
    const provId = `prov-${prov.id}`;
    nodes.push({
      id: provId,
      data: {
        nodeId: provId,
        lens: 'agent',
        category: 'Engineering Harness',
        title: prov.name,
        subtitle: prov.model,
        metric: `${prov.worktrees} worktrees · ${prov.threads} threads`,
        status: prov.active ? 'Active' : 'Standby',
        accent: prov.active ? 'telemetry' : 'warning',
        width: 228,
        height: 92,
        model: 'engineering.job',
        tags: [prov.id, `${prov.running} running`],
      },
    });
  }

  const gateId = 'corpus-runtime-gate';
  nodes.push({
    id: gateId,
    data: {
      nodeId: gateId,
      lens: 'agent',
      category: 'Shura Safety Checkpoint',
      title: 'Corpus Runtime Gate',
      subtitle: 'Enforces >= 75/100 score & Kitabah audit before ORM write',
      metric: 'Al-Qur’an + 8 ONT Nodes',
      status: 'Enforcing',
      accent: 'primary',
      width: 252,
      height: 102,
      controls: ['Amanah RBAC', 'Mizan Precision', 'Shura HITL Approval'],
    },
  });

  for (const ag of agents) {
    const agNodeId = `agent-${ag.id}`;
    nodes.push({
      id: agNodeId,
      data: {
        nodeId: agNodeId,
        lens: 'agent',
        category: ag.isLead ? `Lead Agent · ${ag.department}` : ag.department,
        title: ag.name,
        subtitle: ag.currentTask,
        metric: `${ag.status} · ${ag.tasksCompleted} tasks`,
        status: ag.status,
        accent: accentForAgent(ag.accent),
        width: 244,
        height: 100,
        model: 'intelligence.agent',
        recordId: ag.id,
        agentId: ag.id,
        tags: [ag.role, ag.status],
      },
    });

    if (providerList.length > 0 && (ag.department.toLowerCase().includes('engineering') || ag.isLead)) {
      const primaryProv = providerList[0];
      edges.push({
        id: `e-prov-${primaryProv.id}-${agNodeId}`,
        source: `prov-${primaryProv.id}`,
        target: agNodeId,
        label: 'harness',
        animated: ag.status === 'Working',
        data: { accent: 'telemetry' },
      });
    }

    edges.push({
      id: `e-${agNodeId}-${gateId}`,
      source: agNodeId,
      target: gateId,
      label: 'proposals',
      animated: ag.status === 'Working',
      data: { accent: accentForAgent(ag.accent) },
    });
  }

  for (const target of ALLOWED_AGENT_TARGET_MODELS) {
    const targetNodeId = `model-${target.model}`;
    nodes.push({
      id: targetNodeId,
      data: {
        nodeId: targetNodeId,
        lens: 'agent',
        category: 'Target ORM Model',
        title: target.label.split(' (')[0],
        subtitle: target.model,
        metric: 'ACL & Corpus Gated',
        status: 'Protected',
        accent: 'positive',
        width: 220,
        height: 88,
        model: target.model,
      },
    });

    edges.push({
      id: `e-${gateId}-${targetNodeId}`,
      source: gateId,
      target: targetNodeId,
      label: 'guarded write',
      data: { accent: 'positive' },
    });
  }

  return {
    lens: 'agent',
    direction: 'RIGHT',
    algorithm: 'layered',
    nodes,
    edges,
  };
}
