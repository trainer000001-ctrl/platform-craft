import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AiAgentDto, WorkflowDto, WorkspaceDto } from '@craft/contract';
import {
  buildWorkspaceDomainFilter,
  filterAgentsForScope,
  filterWorkflowsForScope,
  resolveWorkspaceScope,
} from './workspaceScope';

const SAMPLE_WORKSPACES: WorkspaceDto[] = [
  { id: 'company', name: 'Company', icon: 'company', memberCount: 42, activeTasks: 12 },
  { id: 'novalabs-engineering', name: 'Engineering', icon: 'engineering', memberCount: 16, activeTasks: 6 },
  { id: 'finance', name: 'Finance', icon: 'finance', memberCount: 8, activeTasks: 4 },
];

const SAMPLE_WORKFLOWS: WorkflowDto[] = [
  {
    id: 'wf-1',
    title: 'Release v2.0',
    department: 'Engineering',
    progress: 72,
    status: 'Running',
    owner: 'Engineering Agent',
    stepsCompleted: 5,
    stepsTotal: 7,
    lastUpdated: '2m ago',
  },
  {
    id: 'wf-2',
    title: 'Invoice INV-0027',
    department: 'Finance',
    progress: 0,
    status: 'Pending',
    owner: 'Finance Agent',
    stepsCompleted: 0,
    stepsTotal: 4,
    lastUpdated: '15m ago',
  },
];

const SAMPLE_AGENTS: AiAgentDto[] = [
  {
    id: 'ag-1',
    name: 'Engineering Agent',
    status: 'Active',
    department: 'Engineering',
    role: 'Delivery',
    accent: 'cyan',
    isLead: false,
    sparkline: [60, 70, 80],
    tasksCompleted: 14,
    currentTask: 'Review release',
  },
  {
    id: 'ag-2',
    name: 'Finance Agent',
    status: 'Active',
    department: 'Finance',
    role: 'Treasury',
    accent: 'emerald',
    isLead: false,
    sparkline: [80, 85, 90],
    tasksCompleted: 18,
    currentTask: 'Audit invoices',
  },
];

describe('workspaceScope resolver & domain filters', () => {
  it('resolves tenant-prefixed workspace ids without dropping scope', () => {
    const scope = resolveWorkspaceScope('novalabs-engineering', SAMPLE_WORKSPACES);
    assert.equal(scope.icon, 'engineering');
    assert.deepEqual(scope.departmentFilter, ['Engineering']);
    assert.equal(scope.defaultSurface, 'workbench');
  });

  it('produces empty domain filter for global company scope', () => {
    const scope = resolveWorkspaceScope('company', SAMPLE_WORKSPACES);
    assert.deepEqual(buildWorkspaceDomainFilter(scope, 'workflow.pipeline'), []);
    assert.equal(filterWorkflowsForScope(SAMPLE_WORKFLOWS, scope).length, 2);
    assert.equal(filterAgentsForScope(SAMPLE_AGENTS, scope).length, 2);
  });

  it('narrows workflows, agents, and model domain filters when scoped', () => {
    const engScope = resolveWorkspaceScope('novalabs-engineering', SAMPLE_WORKSPACES);
    assert.deepEqual(buildWorkspaceDomainFilter(engScope, 'workflow.pipeline'), [
      ['department', 'in', ['Engineering']],
    ]);
    assert.equal(filterWorkflowsForScope(SAMPLE_WORKFLOWS, engScope).length, 1);
    assert.equal(filterAgentsForScope(SAMPLE_AGENTS, engScope)[0].name, 'Engineering Agent');

    const extraWorkspaces: WorkspaceDto[] = [
      ...SAMPLE_WORKSPACES,
      { id: 'operations', name: 'Operations', icon: 'operations', memberCount: 7, activeTasks: 5 },
      { id: 'growth', name: 'Growth', icon: 'growth', memberCount: 6, activeTasks: 9 },
    ];

    const finScope = resolveWorkspaceScope('finance', extraWorkspaces);
    assert.deepEqual(buildWorkspaceDomainFilter(finScope, 'finance.invoice'), [
      ['category', 'in', ['Invoice', 'Subscription', 'Infrastructure', 'Procurement']],
    ]);

    const opsScope = resolveWorkspaceScope('operations', extraWorkspaces);
    assert.deepEqual(buildWorkspaceDomainFilter(opsScope, 'finance.invoice'), [
      ['category', 'in', ['Infrastructure', 'Procurement']],
    ]);

    const growthScope = resolveWorkspaceScope('growth', extraWorkspaces);
    assert.deepEqual(buildWorkspaceDomainFilter(growthScope, 'finance.invoice'), [
      ['category', 'in', ['Invoice', 'Subscription']],
    ]);
  });
});
