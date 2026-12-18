import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import type {
  DivineCorpusOverviewResponse,
  HealthSubsystemDto,
  OrganizationDto,
} from '@craft/contract';
import {
  ALL_CORPUS_ENTRIES,
  buildDivineCorpusOverview,
  DIVINE_ONTOLOGY_NODES,
} from '@craft/divine-corpus';
import { AgentCompanionAvatar, MotionProvider } from '@craft/ui';
import { ObservatorySurface } from '../surfaces/ObservatorySurface';
import { CorpusView } from '../components/CorpusView';
import { apiClient } from '../lib/apiClient';

const ORG: OrganizationDto = {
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
};

const SUBSYSTEMS: HealthSubsystemDto[] = [
  {
    id: 'sub-orm',
    name: 'MikroORM Kernel Pool',
    status: 'healthy',
    latencyMs: 12,
    uptime: '99.99%',
    weight: 50,
    detail: 'SQLite WAL pool nominal',
  },
  {
    id: 'sub-corpus',
    name: 'Corpus Runtime Gate',
    status: 'attention',
    latencyMs: 42,
    uptime: '99.90%',
    weight: 50,
    detail: '1 Shura review queued',
  },
];

describe('ObservatorySurface, Bilingual Corpus & Tier-1 Presence (Wave 4)', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders AgentCompanionAvatar across illustrated, monogram, and minimal modes with zero axe violations', async () => {
    const { container } = render(
      <MotionProvider>
        <div className="flex items-center gap-3">
          <AgentCompanionAvatar name="Mizan Steward" state="working" mode="illustrated" />
          <AgentCompanionAvatar name="Amanah Guard" state="verified" mode="monogram" />
          <AgentCompanionAvatar name="System Ping" state="thinking" mode="minimal" />
        </div>
      </MotionProvider>,
    );

    expect(screen.getByRole('img', { name: /Mizan Steward \(working state\)/i })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Amanah Guard \(verified state\)/i })).toHaveTextContent('AG');
    expect(screen.getByRole('img', { name: /System Ping \(thinking state\)/i })).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('switches CorpusView cleanly between EN and ID and links Ontology tab to Spatial Canvas', async () => {
    const user = userEvent.setup();
    const overview: DivineCorpusOverviewResponse = buildDivineCorpusOverview([], []);
    vi.spyOn(apiClient, 'getCorpusOverview').mockResolvedValue(overview);

    const onOpenCanvasOntology = vi.fn();
    const { container } = render(
      <MotionProvider>
        <CorpusView
          onBack={() => {}}
          onOpenCanvasOntology={onOpenCanvasOntology}
        />
      </MotionProvider>,
    );

    await screen.findByText(/8 Enterprise Domains/i);

    // Switch to 4-Kitab Corpus tab and verify EN summary first
    await user.click(screen.getByRole('tab', { name: /4-Kitab Corpus/i }));
    const firstEntry = ALL_CORPUS_ENTRIES[0];
    expect(screen.getByText(firstEntry.summaryEn)).toBeInTheDocument();

    // Toggle to ID locale -> card switches to summaryId cleanly
    await user.click(screen.getByRole('button', { name: 'ID' }));
    expect(screen.getByText(firstEntry.summaryId)).toBeInTheDocument();
    expect(screen.queryByText(firstEntry.summaryEn)).not.toBeInTheDocument();

    // Switch to Divine Ontology tab and verify definitionId + Canvas link button
    await user.click(screen.getByRole('tab', { name: /Ontologi Divine/i }));
    expect(screen.getByText(DIVINE_ONTOLOGY_NODES[0].definitionId)).toBeInTheDocument();

    const canvasBtn = screen.getByRole('button', {
      name: /Buka Graf Ontologi di Canvas/i,
    });
    await user.click(canvasBtn);
    expect(onOpenCanvasOntology).toHaveBeenCalledTimes(1);

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('virtualizes AuditTrailView Corpus Decisions and Field Change Logs inside ObservatorySurface', async () => {
    vi.spyOn(apiClient, 'listDecisionAudits').mockResolvedValue([
      {
        id: 'AUD-2026-001',
        sourceType: 'finance',
        domainId: 'finance',
        actor: 'Ledger Agent',
        actionTitle: 'Approve Treasury Settlement',
        verdict: 'APPROVED',
        matrixScore: 95.4,
        grade: 'S',
        rationale: 'Verified primary QUR-002-282 anchor.',
        corpusCitations: ['QUR-002-282'],
        ontologyNodes: ['ONT-KITABAH'],
        timestamp: '2026-12-18T06:00:00Z',
      },
    ]);
    vi.spyOn(apiClient, 'listFieldAudits').mockResolvedValue([
      {
        id: 'FLD-001',
        model: 'finance.invoice',
        resId: 'inv-1',
        recordName: 'INV/2026/001',
        method: 'write',
        userId: 'user-1',
        userName: 'Executive Admin',
        companyId: 'rocksoul-dx',
        timestamp: '2026-12-18T06:05:00Z',
        lines: [
          {
            id: 'ln-1',
            fieldName: 'state',
            fieldLabel: 'Status',
            fieldType: 'selection',
            oldValue: 'Pending',
            newValue: 'Paid',
          },
        ],
      },
    ]);

    const onSelectSection = vi.fn();
    const { container, rerender } = render(
      <MotionProvider>
        <ObservatorySurface
          organization={ORG}
          section="health"
          onSelectSection={onSelectSection}
          healthSubsystems={SUBSYSTEMS}
          onInspectSubsystem={() => {}}
          onResolveSubsystem={() => {}}
          onBackToDeck={() => {}}
          onRefreshDashboard={() => {}}
          onOpenCanvasOntology={() => {}}
        />
      </MotionProvider>,
    );

    expect(screen.getByText('MikroORM Kernel Pool')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rebalance' })).toBeInTheDocument();

    rerender(
      <MotionProvider>
        <ObservatorySurface
          organization={ORG}
          section="audit"
          onSelectSection={onSelectSection}
          healthSubsystems={SUBSYSTEMS}
          onInspectSubsystem={() => {}}
          onResolveSubsystem={() => {}}
          onBackToDeck={() => {}}
          onRefreshDashboard={() => {}}
          onOpenCanvasOntology={() => {}}
        />
      </MotionProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Approve Treasury Settlement')).toBeInTheDocument();
    });
    expect(screen.getByTestId('virtualized-decision-logs')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Field Change Log/i }));
    await waitFor(() => {
      expect(screen.getByTestId('virtualized-field-logs')).toBeInTheDocument();
    });
    expect(screen.getByText(/INV\/2026\/001/)).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
