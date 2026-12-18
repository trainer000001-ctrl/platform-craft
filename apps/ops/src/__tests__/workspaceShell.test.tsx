import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import type {
  AddonNavItem,
  AiAgentDto,
  AuthStatusDto,
  ModelMetadata,
  OrganizationDto,
  RecordDetailResponse,
  ResUserDto,
  SurfaceId,
  WorkspaceDto,
} from '@craft/contract';
import { designTokens } from '@craft/design-tokens';
import { MotionProvider, WorkspaceShell } from '@craft/ui';
import { AuthGateScreen } from '../components/AuthGateScreen';
import { InspectorContent } from '../surfaces/InspectorContent';
import { WorkbenchSurface } from '../surfaces/WorkbenchSurface';
import { resolveWorkspaceScope } from '../lib/workspaceScope';

const ORGS: OrganizationDto[] = [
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
    tagline: 'Autonomous Research',
    revenueBase: 218900,
    revenueGrowth: 19,
    customersBase: 412,
    customersGrowth: 11,
    utilizationBase: 74,
    utilizationGrowth: 5,
    throughputBase: 95,
    throughputGrowth: 9,
  },
];

const WORKSPACES: WorkspaceDto[] = [
  { id: 'company', name: 'Company', icon: 'company', memberCount: 42, activeTasks: 12 },
  { id: 'engineering', name: 'Engineering', icon: 'engineering', memberCount: 16, activeTasks: 6 },
  { id: 'finance', name: 'Finance', icon: 'finance', memberCount: 8, activeTasks: 4 },
];

const USER: ResUserDto = {
  id: 'user-1',
  login: 'admin@rocksoul.io',
  name: 'Executive Admin',
  email: 'admin@rocksoul.io',
  companyId: 'rocksoul-dx',
  allowedCompanyIds: ['rocksoul-dx', 'novalabs'],
  groupIds: ['group-1'],
  groupXmlIds: ['group_admin'],
  loginEnabled: true,
  active: true,
};

const SAMPLE_AGENTS: AiAgentDto[] = [
  {
    id: 'agent-finance',
    name: 'Finance Agent',
    status: 'Online',
    department: 'Finance',
    role: 'Treasury & Settlements',
    accent: 'amber',
    isLead: false,
    sparkline: [50, 60, 70],
    tasksCompleted: 42,
    currentTask: 'Verify INV-0027',
  },
];

const INVOICE_META: ModelMetadata = {
  model: 'finance.invoice',
  addonName: 'addon-finance',
  navId: 'finance',
  title: 'Financial OS',
  singularTitle: 'Invoice',
  subtitle: 'Ledger & Settlements',
  layer: 'record',
  accent: 'amber',
  icon: 'landmark',
  hasThread: true,
  supportsArchive: true,
  fields: [
    { name: 'code', label: 'Reference', type: 'char', required: true, showInList: true },
    {
      name: 'customerId',
      label: 'Customer',
      type: 'many2one',
      relation: 'relationships.account',
      showInList: true,
    },
    { name: 'amount', label: 'Total Amount', type: 'monetary', showInList: true },
    {
      name: 'status',
      label: 'Status',
      type: 'status',
      options: [
        { value: 'Pending', label: 'Pending' },
        { value: 'Approved', label: 'Approved' },
      ],
      showInList: true,
    },
  ],
  view: {
    defaultMode: 'list',
    supportedModes: ['list', 'form', 'kanban', 'schema'],
    searchFields: ['code'],
    emptyTitle: 'No invoices',
    emptyDescription: 'Create an invoice.',
  },
  actions: [{ name: 'approve_invoice', label: 'Approve & Settle', scope: 'row', variant: 'accent' }],
};

describe('Phase UI-01 Design Tokens, Shell & Contextual Inspector', () => {
  it('exports complete semantic tokens for focus, selection, states, charts, typography, geometry, and motion', () => {
    expect(designTokens.colors.focus.ring).toBeTruthy();
    expect(designTokens.colors.selection.background).toBeTruthy();
    expect(designTokens.colors.states.hover).toBeTruthy();
    expect(designTokens.colors.chart.length).toBeGreaterThanOrEqual(6);
    expect(designTokens.typography.scale.display).toBe('2.25rem');
    expect(designTokens.geometry.spacing.inspectorExpanded).toBe('520px');
    expect(designTokens.geometry.zIndex.modal).toBeGreaterThan(designTokens.geometry.zIndex.drawer);
    expect(designTokens.motion.durationFastMs).toBe(150);
  });

  it('passes WCAG 2.2 AA axe checks and handles surfaces, org/workspace switch, Ctrl+K, Ctrl+J, and [ shortcuts', async () => {
    const user = userEvent.setup();
    const onSelectSurface = vi.fn<(s: SurfaceId) => void>();
    const onSelectOrg = vi.fn<(orgId: string) => void>();
    const onSelectWorkspace = vi.fn<(ws: string) => void>();
    const onToggleCoPilot = vi.fn();
    const onSelectCommand = vi.fn();

    const { container } = render(
      <MotionProvider>
        <WorkspaceShell
          version="2.0.0"
          activeSurface="deck"
          onSelectSurface={onSelectSurface}
          organizations={ORGS}
          activeOrg={ORGS[0]}
          onSelectOrg={onSelectOrg}
          workspaces={WORKSPACES}
          activeWorkspaceId="company"
          onSelectWorkspace={onSelectWorkspace}
          onOpenCreateWorkspace={() => {}}
          notifications={[]}
          onMarkAllRead={() => {}}
          currentUser={USER}
          onLogout={() => {}}
          commandEntries={[
            {
              id: 'surf-workbench',
              label: '02 — Workbench',
              sublabel: 'Open metadata models',
              kind: 'surface',
            },
          ]}
          onSelectCommand={onSelectCommand}
          inspectorTarget={null}
          inspectorTitle="Inspector"
          onCloseInspector={() => {}}
          onToggleCoPilot={onToggleCoPilot}
          inspectorContent={<div>Inspector Body</div>}
          density="comfortable"
          onToggleDensity={() => {}}
          themeMode="standard"
          onToggleThemeMode={() => {}}
        >
          <div>
            <h1>Command Deck Content</h1>
          </div>
        </WorkspaceShell>
      </MotionProvider>,
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();

    // Organization & Workspace switching
    fireEvent.change(screen.getByLabelText('Active Organization'), {
      target: { value: 'novalabs' },
    });
    expect(onSelectOrg).toHaveBeenCalledWith('novalabs');

    fireEvent.change(screen.getByLabelText('Active Workspace Scope'), {
      target: { value: 'finance' },
    });
    expect(onSelectWorkspace).toHaveBeenCalledWith('finance');

    // Five surfaces rendered and switchable
    expect(screen.getAllByRole('button', { name: /03 Canvas/i }).length).toBeGreaterThan(0);
    await user.click(screen.getAllByRole('button', { name: /02 Workbench/i })[0]);
    expect(onSelectSurface).toHaveBeenCalledWith('workbench');

    // Global '[' toggles rail expansion, Ctrl+J toggles Co-Pilot
    fireEvent.keyDown(window, { key: '[' });
    expect(
      screen.getByRole('button', { name: /Collapse surface rail/i }),
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'j', ctrlKey: true });
    expect(onToggleCoPilot).toHaveBeenCalledTimes(1);

    // Cmd/Ctrl+K opens CommandPalette combobox and selects entry
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const searchBox = await screen.findByRole('combobox', {
      name: /Command palette search/i,
    });
    expect(searchBox).toBeInTheDocument();

    fireEvent.keyDown(searchBox, { key: 'Enter' });
    expect(onSelectCommand).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'surf-workbench' }),
    );
  });

  it('opens resizable ContextualInspectorDrawer, hydrates record details/relations/actions, and closes on Escape cleanly', async () => {
    const user = userEvent.setup();
    const onCloseInspector = vi.fn();
    const onRunRecordAction = vi.fn().mockResolvedValue(undefined);
    const onInspectRecord = vi.fn();
    const onLoadRecordDetail = vi.fn<(m: string, id: string) => Promise<RecordDetailResponse>>().mockResolvedValue({
      model: 'finance.invoice',
      record: {
        id: 'fin-1',
        code: 'INV-0027',
        customerId: 'rel-1',
        amount: 18500,
        status: 'Pending',
      },
      one2many: {},
      relations: {
        customerId: [{ id: 'rel-1', label: 'Acme Creative' }],
      },
      permissions: { read: true, write: true, create: true, unlink: true },
      chatter: { messages: [], activities: [], fieldAudits: [] },
      smartButtons: [
        {
          id: 'customer_invoices',
          label: 'Customer Ledger',
          icon: 'landmark',
          targetModel: 'finance.invoice',
          domainField: 'customerId',
          count: 1,
        },
      ],
      attachments: [],
    });

    const { container } = render(
      <MotionProvider>
        <WorkspaceShell
          version="2.0.0"
          activeSurface="workbench"
          onSelectSurface={() => {}}
          organizations={ORGS}
          activeOrg={ORGS[0]}
          onSelectOrg={() => {}}
          workspaces={WORKSPACES}
          activeWorkspaceId="finance"
          onSelectWorkspace={() => {}}
          onOpenCreateWorkspace={() => {}}
          notifications={[]}
          onMarkAllRead={() => {}}
          currentUser={USER}
          onLogout={() => {}}
          commandEntries={[]}
          onSelectCommand={() => {}}
          inspectorTarget={{ kind: 'record', model: 'finance.invoice', recordId: 'fin-1' }}
          inspectorTitle="Invoice"
          inspectorSubtitle="finance.invoice · fin-1"
          onCloseInspector={onCloseInspector}
          onToggleCoPilot={() => {}}
          inspectorContent={
            <InspectorContent
              target={{ kind: 'record', model: 'finance.invoice', recordId: 'fin-1' }}
              agents={SAMPLE_AGENTS}
              models={{ 'finance.invoice': INVOICE_META }}
              activeWorkspaceLabel="Finance"
              onSelectAgent={() => {}}
              onTogglePause={() => {}}
              onDispatchTask={async () => {}}
              onRunLiveAi={async () => {
                throw new Error('unused');
              }}
              onApplyProposal={async () => ({ model: 'finance.invoice' })}
              onLoadRecordDetail={onLoadRecordDetail}
              onRunRecordAction={onRunRecordAction}
              onInspectRecord={onInspectRecord}
              onOpenLinkedRecord={() => {}}
              onOpenAudit={() => {}}
              onClose={onCloseInspector}
            />
          }
          density="comfortable"
          onToggleDensity={() => {}}
          themeMode="standard"
          onToggleThemeMode={() => {}}
        >
          <div>
            <h1>Workbench Surface</h1>
          </div>
        </WorkspaceShell>
      </MotionProvider>,
    );

    expect((await screen.findAllByText('INV-0027')).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Acme Creative').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('1 records →')).toBeInTheDocument();

    const drawer = screen.getByRole('complementary', { name: 'Invoice' });
    expect(drawer).toHaveAttribute('data-inspector-width', 'standard');

    await user.click(screen.getByRole('button', { name: /Expand inspector width/i }));
    expect(drawer).toHaveAttribute('data-inspector-width', 'expanded');

    await user.click(screen.getByRole('button', { name: /Approve & Settle/i }));
    await waitFor(() => {
      expect(onRunRecordAction).toHaveBeenCalledWith('finance.invoice', 'approve_invoice', 'fin-1');
    });

    await user.click(screen.getByRole('button', { name: /Acme Creative/i }));
    expect(onInspectRecord).toHaveBeenCalledWith('relationships.account', 'rel-1');

    const results = await axe(container);
    expect(results).toHaveNoViolations();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCloseInspector).toHaveBeenCalled();
  });

  it('dynamically mounts addon navigation items in WorkbenchSurface and exposes row Inspect alongside MetadataModelView', async () => {
    const user = userEvent.setup();
    const onInspectRecord = vi.fn();
    const customAddonModel: ModelMetadata = {
      ...INVOICE_META,
      model: 'treasury.forecast',
      addonName: 'addon-custom-treasury',
      navId: 'treasury' as ModelMetadata['navId'],
      title: 'Treasury Forecast',
      singularTitle: 'Forecast',
    };
    const dynamicNav: AddonNavItem[] = [
      {
        id: 'finance',
        label: 'Finance',
        icon: 'landmark',
        order: 5,
        addonName: 'addon-finance',
        surfaceId: 'workbench',
        domainGroup: 'finance-assets',
      },
      {
        id: 'treasury' as AddonNavItem['id'],
        label: 'Treasury',
        icon: 'landmark',
        order: 6,
        addonName: 'addon-custom-treasury',
        surfaceId: 'workbench',
        domainGroup: 'finance-assets',
      },
    ];

    render(
      <WorkbenchSurface
        models={[INVOICE_META, customAddonModel]}
        navigation={dynamicNav}
        activeModelKey="finance.invoice"
        onSelectModel={() => {}}
        scope={resolveWorkspaceScope('finance', WORKSPACES)}
        scopeFilterActive
        workspaceFilterEnabled
        onToggleWorkspaceFilter={() => {}}
        activeMeta={INVOICE_META}
        childMetadataMap={{}}
        records={[{ id: 'fin-1', code: 'INV-0027', customerId: 'rel-1', amount: 18500, status: 'Pending' }]}
        relations={{ customerId: [{ id: 'rel-1', label: 'Acme Creative' }] }}
        permissions={{ read: true, write: true, create: true, unlink: true }}
        loading={false}
        includeArchived={false}
        onToggleArchived={() => {}}
        searchQuery=""
        onSearchQueryChange={() => {}}
        activeFilters={[]}
        onToggleFilter={() => {}}
        groupByField=""
        onGroupByChange={() => {}}
        initialRecordId={null}
        onConsumeInitialRecordId={() => {}}
        onInspectRecord={onInspectRecord}
        onOpenRelation={() => {}}
        onBackToDeck={() => {}}
        onCreateRecord={async () => {}}
        onSaveRecord={async () => {}}
        onLoadRecordDetail={async () => ({
          model: 'finance.invoice',
          record: { id: 'fin-1' },
          one2many: {},
          relations: {},
          permissions: { read: true, write: true, create: true, unlink: true },
          chatter: { messages: [], activities: [], fieldAudits: [] },
        })}
        onArchiveOrDelete={async () => {}}
        onOnchange={async () => ({ values: {} })}
        onLoadReadGroup={async () => ({
          model: 'finance.invoice',
          rowKeys: [],
          colKeys: [],
          cells: [],
          totals: {},
          totalCount: 0,
        })}
        onPostChatterMessage={async () => {}}
        onScheduleActivity={async () => {}}
        sortColumn=""
        sortDirection="asc"
        onSortChange={() => {}}
        onNavigateSmartButton={() => {}}
        onUploadAttachment={async () => {}}
        onDownloadAttachment={async () => {}}
        onDeleteAttachment={async () => {}}
        onRunAction={async () => {}}
      />,
    );

    // Custom third-party addon discovered dynamically via AddonNavItem.domainGroup
    expect(screen.getByRole('button', { name: 'Treasury Forecast' })).toBeInTheDocument();

    // MetadataModelView compatibility & quick-inspect entry point
    const inspectBtn = await screen.findByRole('button', { name: 'Inspect INV-0027' });
    await user.click(inspectBtn);
    expect(onInspectRecord).toHaveBeenCalledWith('fin-1');
  });

  it('preserves AuthGateScreen demo and standard sign-in entry flows cleanly', async () => {
    const status: AuthStatusDto = {
      adminClaimed: true,
      authenticated: false,
      requiresSetup: false,
      hasConfiguredUsers: true,
      envPasscodeConfigured: false,
      demoMode: true,
      demoAccounts: [
        {
          id: 'user-admin',
          login: 'admin@rocksoul.io',
          name: 'Executive Admin',
          roleLabel: 'Executive Administrator',
          groupXmlIds: ['group_admin'],
        },
      ],
    };

    const { container } = render(
      <AuthGateScreen status={status} onAuthenticated={() => {}} />,
    );

    expect(screen.getByText('CRAFT Company OS')).toBeInTheDocument();
    expect(screen.getByText('Quick Demo Access')).toBeInTheDocument();
    expect(screen.getByLabelText('Account Email / Login')).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
