import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import type {
  AddonManifest,
  ModelMetadata,
  OrganizationDto,
  WorkspaceDto,
} from '@craft/contract';
import {
  MotionProvider,
  PRESENCE_MODE_STORAGE_KEY,
  type AgentPresenceMode,
} from '@craft/ui';
import { StudioSurface } from '../surfaces/StudioSurface';
import { apiClient } from '../lib/apiClient';

const ORGANIZATIONS: OrganizationDto[] = [
  {
    id: 'rocksoul-dx',
    name: 'RockSoul DX Co.',
    tagline: 'Primary HQ',
    revenueBase: 482000,
    revenueGrowth: 18,
    customersBase: 36,
    customersGrowth: 12,
    utilizationBase: 86,
    utilizationGrowth: 6,
    throughputBase: 94,
    throughputGrowth: 4,
  },
  {
    id: 'novalabs',
    name: 'NovaLabs Systems',
    tagline: 'AI R&D Subsidiary',
    revenueBase: 260000,
    revenueGrowth: 22,
    customersBase: 19,
    customersGrowth: 9,
    utilizationBase: 82,
    utilizationGrowth: 5,
    throughputBase: 91,
    throughputGrowth: 3,
  },
  {
    id: 'hyperion-ops',
    name: 'Hyperion Robotics',
    tagline: 'Industrial Automation',
    revenueBase: 310000,
    revenueGrowth: 15,
    customersBase: 14,
    customersGrowth: 7,
    utilizationBase: 88,
    utilizationGrowth: 4,
    throughputBase: 93,
    throughputGrowth: 5,
  },
];

const WORKSPACES: WorkspaceDto[] = [
  { id: 'company', name: 'Company', icon: 'company', memberCount: 42, activeTasks: 12 },
  { id: 'engineering', name: 'Engineering', icon: 'engineering', memberCount: 16, activeTasks: 6 },
];

const ADDONS: AddonManifest[] = [
  {
    name: 'addon-base',
    displayName: 'Core Base Kernel',
    version: '2.0.0',
    category: 'core',
    summary: 'Core RBAC, sequences, crons, and attachment primitives.',
    depends: [],
    autoInstall: true,
    models: ['res.users'],
  },
];

const MODELS: Record<string, ModelMetadata> = {
  'res.users': {
    model: 'res.users',
    addonName: 'addon-base',
    navId: 'admin',
    title: 'Users',
    singularTitle: 'User',
    subtitle: 'Identity & Access',
    layer: 'record',
    accent: 'cyan',
    icon: 'Users',
    fields: [{ name: 'name', label: 'Name', type: 'char', required: true }],
    view: {
      defaultMode: 'list',
      supportedModes: ['list', 'form'],
      searchFields: ['name'],
      emptyTitle: 'No users',
      emptyDescription: 'Create a user.',
    },
    actions: [],
  },
};

function mockAdminEndpoints() {
  vi.spyOn(apiClient, 'listUsers').mockResolvedValue([
    {
      id: 'user-1',
      login: 'admin@rocksoul.io',
      name: 'Executive Admin',
      email: 'admin@rocksoul.io',
      companyId: 'rocksoul-dx',
      allowedCompanyIds: ['rocksoul-dx', 'novalabs', 'hyperion-ops'],
      groupIds: ['grp-admin'],
      groupXmlIds: ['group_admin'],
      loginEnabled: true,
      active: true,
    },
  ]);
  vi.spyOn(apiClient, 'listGroups').mockResolvedValue([
    {
      id: 'grp-admin',
      xmlId: 'group_admin',
      name: 'Administration',
      category: 'System',
      comment: 'Full system access',
    },
    {
      id: 'grp-fin',
      xmlId: 'group_finance',
      name: 'Finance',
      category: 'Accounting',
      comment: 'Finance ledger access',
    },
  ]);
  vi.spyOn(apiClient, 'listAccessControls').mockResolvedValue([
    {
      id: 'acl-1',
      name: 'finance.invoice.user',
      model: 'finance.invoice',
      groupId: 'grp-fin',
      groupXmlId: 'group_finance',
      permRead: true,
      permWrite: true,
      permCreate: true,
      permUnlink: false,
    },
  ]);
  vi.spyOn(apiClient, 'listRules').mockResolvedValue([
    {
      id: 'rule-1',
      name: 'Multi-Company Isolation',
      model: 'finance.invoice',
      domainJson: '[["company_id", "in", ["company_id"]]]',
      groupsJson: '[]',
      global: true,
      active: true,
      permRead: true,
      permWrite: true,
      permCreate: true,
      permUnlink: true,
    },
  ]);
  vi.spyOn(apiClient, 'listSequences').mockResolvedValue([
    {
      id: 'seq-1',
      code: 'finance.invoice',
      name: 'Invoice Sequence',
      prefix: 'INV/',
      suffix: '',
      padding: 4,
      numberNext: 12,
      numberIncrement: 1,
      active: true,
    },
  ]);
  vi.spyOn(apiClient, 'listCrons').mockResolvedValue([
    {
      id: 'cron-1',
      name: 'Daily Treasury Audit',
      model: 'finance.invoice',
      methodName: 'run_daily_audit',
      intervalNumber: 1,
      intervalType: 'days',
      active: true,
      lastStatus: 'Healthy',
    },
  ]);
  vi.spyOn(apiClient, 'listModules').mockResolvedValue([
    {
      id: 'mod-1',
      name: 'addon-base',
      displayName: 'Core Base Kernel',
      version: '2.0.0',
      category: 'core',
      state: 'installed',
      depends: [],
      models: ['res.users'],
      extensions: [],
    },
  ]);
  vi.spyOn(apiClient, 'listIrModels').mockResolvedValue([
    {
      id: 'im-1',
      model: 'res.users',
      name: 'Users',
      addonName: 'addon-base',
      archetype: 'model',
      fieldCount: 8,
      inheritsFrom: ['base.model'],
      hasThread: false,
    },
  ]);
  vi.spyOn(apiClient, 'listAllAttachments').mockResolvedValue([]);
}

describe('StudioSurface (Wave 5 UI-05)', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    localStorage.removeItem(PRESENCE_MODE_STORAGE_KEY);
  });

  it('loads all organizations dynamically in Security multi-company checkboxes (including hyperion-ops) and passes axe', async () => {
    mockAdminEndpoints();
    const user = userEvent.setup();
    const onSelectSection = vi.fn();

    const { container } = render(
      <MotionProvider>
        <StudioSurface
          section="security"
          onSelectSection={onSelectSection}
          kernelVersion="2.3.0"
          addons={ADDONS}
          loadOrder={['addon-base']}
          models={MODELS}
          organizations={ORGANIZATIONS}
          workspaces={WORKSPACES}
          activeWorkspaceId="company"
          onSelectWorkspace={() => {}}
          onCreateWorkspace={() => {}}
          density="comfortable"
          onToggleDensity={() => {}}
          themeMode="standard"
          onToggleThemeMode={() => {}}
          presenceMode="illustrated"
          onChangePresenceMode={() => {}}
          onJumpToModel={() => {}}
          onOpenHelpModal={() => {}}
          onBackToDeck={() => {}}
        />
      </MotionProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Executive Admin')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Edit Groups' }));

    const companyContainer = await screen.findByTestId('allowed-companies-user-1');
    expect(companyContainer).toHaveTextContent('rocksoul-dx');
    expect(companyContainer).toHaveTextContent('novalabs');
    expect(companyContainer).toHaveTextContent('hyperion-ops');

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('renders Addons topological graph and switches Character Presence mode cleanly with zero axe violations', async () => {
    mockAdminEndpoints();
    const onChangePresenceMode = vi.fn<(m: AgentPresenceMode) => void>();

    const { container, rerender } = render(
      <MotionProvider>
        <StudioSurface
          section="addons"
          onSelectSection={() => {}}
          kernelVersion="2.3.0"
          addons={ADDONS}
          loadOrder={['addon-base']}
          models={MODELS}
          organizations={ORGANIZATIONS}
          workspaces={WORKSPACES}
          activeWorkspaceId="company"
          onSelectWorkspace={() => {}}
          onCreateWorkspace={() => {}}
          density="comfortable"
          onToggleDensity={() => {}}
          themeMode="standard"
          onToggleThemeMode={() => {}}
          presenceMode="illustrated"
          onChangePresenceMode={onChangePresenceMode}
          onJumpToModel={() => {}}
          onOpenHelpModal={() => {}}
          onBackToDeck={() => {}}
        />
      </MotionProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Topological Addon Boot Order/i)).toBeInTheDocument();
    });

    rerender(
      <MotionProvider>
        <StudioSurface
          section="presence"
          onSelectSection={() => {}}
          kernelVersion="2.3.0"
          addons={ADDONS}
          loadOrder={['addon-base']}
          models={MODELS}
          organizations={ORGANIZATIONS}
          workspaces={WORKSPACES}
          activeWorkspaceId="company"
          onSelectWorkspace={() => {}}
          onCreateWorkspace={() => {}}
          density="comfortable"
          onToggleDensity={() => {}}
          themeMode="standard"
          onToggleThemeMode={() => {}}
          presenceMode="illustrated"
          onChangePresenceMode={onChangePresenceMode}
          onJumpToModel={() => {}}
          onOpenHelpModal={() => {}}
          onBackToDeck={() => {}}
        />
      </MotionProvider>,
    );

    const monogramBtn = screen.getByRole('radio', { name: /Monogram Badge/i });
    fireEvent.click(monogramBtn);
    expect(onChangePresenceMode).toHaveBeenCalledWith('monogram');

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
