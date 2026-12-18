import type {
  AiAgentDto,
  DomainNode,
  WorkflowDto,
  WorkspaceDto,
  WorkspaceScopeSpec,
} from '@craft/contract';

function normalizeWorkspaceKind(
  workspaceId: string,
  ws?: WorkspaceDto,
): WorkspaceDto['icon'] {
  if (ws?.icon) return ws.icon;
  const tail = workspaceId
    .replace(/^(novalabs|hyperion|rocksoul)-/, '')
    .toLowerCase();
  if (
    tail === 'engineering' ||
    tail === 'product' ||
    tail === 'operations' ||
    tail === 'growth' ||
    tail === 'finance' ||
    tail === 'company'
  ) {
    return tail;
  }
  return 'company';
}

export function resolveWorkspaceScope(
  workspaceId: string,
  workspaces: WorkspaceDto[],
): WorkspaceScopeSpec {
  const matched =
    workspaces.find((w) => w.id === workspaceId) ?? workspaces[0] ?? null;
  const effectiveId = matched?.id ?? workspaceId ?? 'company';
  const kind = normalizeWorkspaceKind(effectiveId, matched ?? undefined);
  const label = matched?.name ?? 'Company';

  switch (kind) {
    case 'engineering':
      return {
        workspaceId: effectiveId,
        label,
        icon: 'engineering',
        defaultSurface: 'workbench',
        departmentFilter: ['Engineering'],
        orgUnitIds: ['org-1', 'org-nvl-1'],
        pinnedModels: [
          'engineering.job',
          'workflow.pipeline',
          'intelligence.agent',
          'resources.asset',
        ],
        agentDepartments: ['Engineering'],
      };
    case 'product':
      return {
        workspaceId: effectiveId,
        label,
        icon: 'product',
        defaultSurface: 'workbench',
        departmentFilter: ['Engineering', 'Growth'],
        orgUnitIds: ['org-1', 'org-2', 'org-nvl-1'],
        pinnedModels: [
          'workflow.pipeline',
          'engineering.job',
          'organization.unit',
          'intelligence.agent',
        ],
        agentDepartments: ['Engineering', 'Executive Office'],
      };
    case 'operations':
      return {
        workspaceId: effectiveId,
        label,
        icon: 'operations',
        defaultSurface: 'deck',
        departmentFilter: ['Operations'],
        orgUnitIds: ['org-4', 'org-hyp-1'],
        pinnedModels: [
          'resources.asset',
          'workflow.pipeline',
          'integrations.connector',
          'intelligence.agent',
        ],
        agentDepartments: ['Operations'],
      };
    case 'growth':
      return {
        workspaceId: effectiveId,
        label,
        icon: 'growth',
        defaultSurface: 'workbench',
        departmentFilter: ['Growth', 'Sales'],
        orgUnitIds: ['org-2'],
        pinnedModels: [
          'relationships.account',
          'communication.thread',
          'workflow.pipeline',
          'intelligence.agent',
        ],
        agentDepartments: ['Sales', 'Executive Office'],
      };
    case 'finance':
      return {
        workspaceId: effectiveId,
        label,
        icon: 'finance',
        defaultSurface: 'workbench',
        departmentFilter: ['Finance'],
        orgUnitIds: ['org-3'],
        pinnedModels: [
          'finance.invoice',
          'workflow.pipeline',
          'intelligence.agent',
          'organization.unit',
        ],
        agentDepartments: ['Finance'],
      };
    case 'company':
    default:
      return {
        workspaceId: effectiveId,
        label,
        icon: 'company',
        defaultSurface: 'deck',
        pinnedModels: [
          'workflow.pipeline',
          'finance.invoice',
          'intelligence.agent',
          'organization.unit',
        ],
      };
  }
}

export function buildWorkspaceDomainFilter(
  scope: WorkspaceScopeSpec,
  modelKey: string,
): DomainNode[] {
  if (scope.icon === 'company' || !scope.departmentFilter?.length) {
    return [];
  }

  if (modelKey === 'workflow.pipeline' || modelKey === 'organization.unit') {
    return [['department', 'in', scope.departmentFilter]];
  }

  if (modelKey === 'intelligence.agent' && scope.agentDepartments?.length) {
    return [['department', 'in', scope.agentDepartments]];
  }

  if (modelKey === 'finance.invoice') {
    if (scope.icon === 'operations') {
      return [['category', 'in', ['Infrastructure', 'Procurement']]];
    }
    if (scope.icon === 'growth') {
      return [['category', 'in', ['Invoice', 'Subscription']]];
    }
    if (scope.icon === 'finance') {
      return [
        ['category', 'in', ['Invoice', 'Subscription', 'Infrastructure', 'Procurement']],
      ];
    }
    return [];
  }

  return [];
}

export function filterWorkflowsForScope(
  workflows: WorkflowDto[],
  scope: WorkspaceScopeSpec,
): WorkflowDto[] {
  if (scope.icon === 'company' || !scope.departmentFilter?.length) {
    return workflows;
  }
  const matched = workflows.filter((wf) =>
    scope.departmentFilter!.some(
      (dept) => wf.department.toLowerCase() === dept.toLowerCase(),
    ),
  );
  return matched;
}

export function filterAgentsForScope(
  agents: AiAgentDto[],
  scope: WorkspaceScopeSpec,
): AiAgentDto[] {
  if (scope.icon === 'company' || !scope.agentDepartments?.length) {
    return agents;
  }
  return agents.filter((agent) =>
    scope.agentDepartments!.some(
      (dept) => agent.department.toLowerCase() === dept.toLowerCase(),
    ),
  );
}
