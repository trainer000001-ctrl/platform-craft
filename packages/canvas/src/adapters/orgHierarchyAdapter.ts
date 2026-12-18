import type { OrganizationDto } from '@craft/contract';
import type {
  CanvasEdgeBlueprint,
  CanvasGraphBlueprint,
  CanvasNodeBlueprint,
} from '../types';

/**
 * Pure projection of organization root + organization.unit (parentUnitId tree)
 * + linked relationships.account counts per tenant.
 */
export function buildOrgHierarchyGraph(
  organization: OrganizationDto,
  orgUnits: Array<Record<string, unknown>>,
  accounts: Array<Record<string, unknown>> = [],
): CanvasGraphBlueprint {
  const nodes: CanvasNodeBlueprint[] = [];
  const edges: CanvasEdgeBlueprint[] = [];

  const rootId = `org-root-${organization.id}`;
  nodes.push({
    id: rootId,
    data: {
      nodeId: rootId,
      lens: 'org',
      category: 'Active Tenant Organization',
      title: organization.name,
      subtitle: organization.tagline,
      metric: `${orgUnits.length} teams · ${accounts.length} accounts`,
      status: 'Active',
      accent: 'primary',
      width: 260,
      height: 102,
      model: 'organization.unit',
      tags: [`rev:$${organization.revenueBase}k`, `util:${organization.utilizationBase}%`],
    },
  });

  const unitIds = new Set(orgUnits.map((u) => String(u.id ?? '')).filter(Boolean));
  const accountsByOwner = new Map<string, number>();
  for (const acc of accounts) {
    const owner = String(acc.owner ?? acc.accountManager ?? '').toLowerCase();
    if (owner) {
      accountsByOwner.set(owner, (accountsByOwner.get(owner) ?? 0) + 1);
    }
  }

  for (const unit of orgUnits) {
    const id = String(unit.id ?? '');
    if (!id) continue;
    const name = String(unit.name ?? id);
    const dept = String(unit.department ?? 'General');
    const lead = String(unit.lead ?? 'Unassigned');
    const headcount = Number(unit.headcount ?? 0);
    const focusScore = Number(unit.focusScore ?? 0);
    const status = String(unit.status ?? 'Active');
    const parentUnitId = unit.parentUnitId ? String(unit.parentUnitId) : '';
    const unitNodeId = `unit-${id}`;

    nodes.push({
      id: unitNodeId,
      data: {
        nodeId: unitNodeId,
        lens: 'org',
        category: `${dept} Unit`,
        title: name,
        subtitle: `Lead: ${lead}`,
        metric: `${headcount} members · ${focusScore}% focus`,
        status,
        accent: status === 'Hiring' ? 'warning' : 'telemetry',
        width: 242,
        height: 98,
        model: 'organization.unit',
        recordId: id,
        tags: [dept, status],
      },
    });

    if (parentUnitId && unitIds.has(parentUnitId) && parentUnitId !== id) {
      edges.push({
        id: `e-unit-${parentUnitId}-${id}`,
        source: `unit-${parentUnitId}`,
        target: unitNodeId,
        label: 'reports to',
        data: { accent: 'telemetry' },
      });
    } else {
      edges.push({
        id: `e-root-${id}`,
        source: rootId,
        target: unitNodeId,
        label: 'division',
        data: { accent: 'primary' },
      });
    }
  }

  if (accounts.length > 0) {
    const growthOrRoot =
      orgUnits.find((u) => String(u.department ?? '').toLowerCase().includes('growth'))?.id ??
      orgUnits.find((u) => String(u.department ?? '').toLowerCase().includes('sales'))?.id ??
      orgUnits[0]?.id;
    const parentTarget = growthOrRoot ? `unit-${String(growthOrRoot)}` : rootId;
    const accHubId = `accounts-hub-${organization.id}`;
    const totalPipeline = accounts.reduce(
      (sum, a) => sum + Number(a.dealValue ?? a.mrr ?? 0),
      0,
    );
    nodes.push({
      id: accHubId,
      data: {
        nodeId: accHubId,
        lens: 'org',
        category: 'Relationship OS Cluster',
        title: `${accounts.length} Enterprise Accounts`,
        subtitle: accounts
          .slice(0, 3)
          .map((a) => String(a.name ?? a.company ?? 'Account'))
          .join(' · '),
        metric: totalPipeline > 0 ? `$${totalPipeline.toLocaleString()} portfolio` : `${accounts.length} linked`,
        status: 'Linked',
        accent: 'positive',
        width: 244,
        height: 96,
        model: 'relationships.account',
      },
    });
    edges.push({
      id: `e-${parentTarget}-${accHubId}`,
      source: parentTarget,
      target: accHubId,
      label: `${accounts.length} accounts`,
      animated: true,
      data: { accent: 'positive' },
    });
  }

  return {
    lens: 'org',
    direction: 'DOWN',
    algorithm: 'layered',
    nodes,
    edges,
  };
}
