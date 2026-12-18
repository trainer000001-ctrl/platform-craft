import {
  ActivityCategory,
  ActivityEventDto,
  AiAgentDto,
  EngineeringProviderDto,
  HealthSubsystemDto,
  LiveFinancialKpiDto,
  MetricsTimeframe,
  ModelMetadata,
  NavSectionId,
  OrganizationDto,
  WorkflowDto,
} from '@craft/contract';

export const OPS_ASSETS = {
  heroBackdrop: '/src/assets/images/hero_cyber_core_bg.svg',
  cassetteArt: '/src/assets/images/cassette_rock_dx.svg',
  mascotBot: '/src/assets/images/mascot_craft_bot.svg',
  commanderAvatar: '/src/assets/images/avatar_commander.svg',
} as const;

export const ENGINEERING_PIPELINE_STEPS = [
  'Code',
  'Build',
  'Test',
  'Review',
  'Deploy',
  'Remote Environments',
  'Git Integration',
  'Multi-Agent Execution',
];

export function calculateCompanyHealth(subsystems: HealthSubsystemDto[]): {
  score: number;
  label: 'Healthy' | 'Degraded' | 'Critical';
  attentionCount: number;
} {
  if (subsystems.length === 0) {
    return { score: 100, label: 'Healthy', attentionCount: 0 };
  }
  const totalWeight = subsystems.reduce((sum, s) => sum + s.weight, 0);
  const healthyWeight = subsystems
    .filter((s) => s.status === 'healthy')
    .reduce((sum, s) => sum + s.weight, 0);
  const attentionCount = subsystems.filter((s) => s.status === 'attention').length;
  const score = totalWeight > 0 ? Math.round((healthyWeight / totalWeight) * 100) : 100;
  const label = score >= 85 ? 'Healthy' : score >= 65 ? 'Degraded' : 'Critical';
  return { score, label, attentionCount };
}

export function formatLiveMetrics(
  liveKpis: LiveFinancialKpiDto,
  timeframe: MetricsTimeframe,
) {
  const recognized = liveKpis.settledRevenue + liveKpis.approvedRevenue;
  const scale = timeframe === 'this-month' ? 1 : timeframe === 'last-quarter' ? 3 : 12;
  const revenueDisplay = recognized * scale;
  const pendingDisplay = liveKpis.pendingReceivables * scale;

  return {
    revenueFormatted: `$${revenueDisplay.toLocaleString('en-US')}`,
    revenueSublabel:
      pendingDisplay > 0
        ? `+$${pendingDisplay.toLocaleString('en-US')} pending`
        : `${liveKpis.paidInvoiceCount}/${liveKpis.totalInvoiceCount} settled`,
    treasuryFormatted: `$${(liveKpis.netTreasury * scale).toLocaleString('en-US')}`,
    customersFormatted: String(liveKpis.activeCustomersCount),
    customersSublabel: 'Live CRM',
    utilizationFormatted: `${liveKpis.avgResourceUtilization}%`,
    utilizationSublabel: 'Cluster avg',
    throughputFormatted: `${liveKpis.workflowThroughput}%`,
    throughputSublabel: 'Live pipelines',
  };
}

export function computeKeyMetrics(
  org: OrganizationDto,
  timeframe: MetricsTimeframe,
) {
  const factor =
    timeframe === 'this-month' ? 1 : timeframe === 'last-quarter' ? 2.85 : 9.4;
  const customerFactor =
    timeframe === 'this-month' ? 1 : timeframe === 'last-quarter' ? 1.18 : 1.46;
  const growthOffset =
    timeframe === 'this-month' ? 0 : timeframe === 'last-quarter' ? 3 : 7;

  const revenue = Math.round(org.revenueBase * factor);
  const customers = Math.round(org.customersBase * customerFactor);
  const utilization = Math.min(
    99,
    org.utilizationBase + (timeframe === 'ytd' ? 4 : timeframe === 'last-quarter' ? 2 : 0),
  );
  const throughput = Math.min(
    99,
    org.throughputBase + (timeframe === 'ytd' ? 1 : 0),
  );

  return {
    revenueFormatted: `$${revenue.toLocaleString('en-US')}`,
    revenueDelta: `+${org.revenueGrowth + growthOffset}%`,
    customersFormatted: customers.toLocaleString('en-US'),
    customersDelta: `+${org.customersGrowth + Math.floor(growthOffset / 2)}%`,
    utilizationFormatted: `${utilization}%`,
    utilizationDelta: `+${org.utilizationGrowth}%`,
    throughputFormatted: `${throughput}%`,
    throughputDelta: `+${org.throughputGrowth}%`,
  };
}

export function filterActivities(
  activities: ActivityEventDto[],
  category: 'all' | ActivityCategory,
): ActivityEventDto[] {
  if (category === 'all') return activities;
  return activities.filter((item) => item.category === category);
}

export function aggregateEngineeringStats(providers: EngineeringProviderDto[]) {
  return providers
    .filter((p) => p.active)
    .reduce(
      (acc, p) => ({
        worktrees: acc.worktrees + p.worktrees,
        threads: acc.threads + p.threads,
        running: acc.running + p.running,
      }),
      { worktrees: 0, threads: 0, running: 0 },
    );
}

export interface OpsCommandResult {
  id: string;
  label: string;
  sublabel: string;
  kind: 'module' | 'workflow' | 'agent' | 'action';
  targetNav?: NavSectionId;
  entityId?: string;
}

export function searchOpsCommands(
  query: string,
  models: ModelMetadata[],
  workflows: WorkflowDto[],
  agents: AiAgentDto[],
): OpsCommandResult[] {
  const q = query.trim().toLowerCase();
  const items: OpsCommandResult[] = [
    {
      id: 'cmd-home',
      label: 'Command Center',
      sublabel: 'Return to CRAFT Company OS overview',
      kind: 'module',
      targetNav: 'command-center',
    },
    {
      id: 'action-corpus',
      label: 'Open Divine Corpus & Domain Scoring Matrix',
      sublabel: "Full view: Al-Qur'an + 3 Kitab dataset, 8 ontology nodes & 8x5 matrix",
      kind: 'module',
      targetNav: 'corpus',
    },
    {
      id: 'action-governance',
      label: 'Open Enterprise Governance & CI/CD Console',
      sublabel: 'Full view: Local/CI gates, Plan-Task JSON schema & Docs Index',
      kind: 'module',
      targetNav: 'governance',
    },
    {
      id: 'action-audit',
      label: 'Open Kitabah Decision Audit Trail & Export',
      sublabel: 'Inspect every corpus-gated decision & export CSV/JSON',
      kind: 'module',
      targetNav: 'audit',
    },
    {
      id: 'action-addons',
      label: 'Inspect Addon Kernel & Dependency Graph',
      sublabel: 'View loaded Odoo-style packages/addon-* modules & MikroORM models',
      kind: 'action',
      entityId: 'addon-registry',
    },
    {
      id: 'action-deploy-agent',
      label: 'Deploy AI Agent',
      sublabel: 'Create a new agent via addon-intelligence metadata form',
      kind: 'action',
      entityId: 'deploy-agent',
    },
    ...models.map((m) => ({
      id: `mod-${m.model}`,
      label: m.title,
      sublabel: `${m.subtitle}`,
      kind: 'module' as const,
      targetNav: m.navId,
    })),
    ...workflows.map((w) => ({
      id: `wf-${w.id}`,
      label: `Run ${w.title}`,
      sublabel: `${w.department} · ${w.status} (${w.progress}%)`,
      kind: 'workflow' as const,
      entityId: w.id,
    })),
    ...agents.map((a) => ({
      id: `ag-${a.id}`,
      label: `Inspect & Run ${a.name}`,
      sublabel: `${a.status} · ${a.department}`,
      kind: 'agent' as const,
      entityId: a.id,
    })),
  ];

  if (!q) return items.slice(0, 10);
  return items.filter(
    (item) =>
      item.label.toLowerCase().includes(q) ||
      item.sublabel.toLowerCase().includes(q) ||
      (item.targetNav && item.targetNav.toLowerCase().includes(q)),
  );
}
