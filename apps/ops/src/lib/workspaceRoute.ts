import type { NavSectionId, SurfaceId } from '@craft/contract';

export type ObservatorySection = 'health' | 'audit' | 'governance' | 'corpus';
export type StudioSection =
  | 'addons'
  | 'security'
  | 'automation'
  | 'presence';
export type CanvasLens = 'workflow' | 'agent' | 'ontology' | 'org';

export interface WorkspaceRouteState {
  surface: SurfaceId;
  orgId: string;
  workspaceId: string;
  modelKey: string;
  recordId: string | null;
  canvasLens: CanvasLens;
  observatorySection: ObservatorySection;
  studioSection: StudioSection;
}

const DEFAULT_MODEL = 'workflow.pipeline';

export function parseWorkspaceRoute(
  pathname: string,
  search: string,
  navToModel?: Record<string, string>,
): WorkspaceRouteState {
  const params = new URLSearchParams(search);
  const orgId = params.get('org') || 'rocksoul-dx';
  const workspaceId = params.get('ws') || 'company';
  const cleanPath = pathname.replace(/\/+$/, '') || '/deck';
  const segments = cleanPath.split('/').filter(Boolean);
  const head = segments[0] || 'deck';

  const base: WorkspaceRouteState = {
    surface: 'deck',
    orgId,
    workspaceId,
    modelKey: DEFAULT_MODEL,
    recordId: null,
    canvasLens: 'workflow',
    observatorySection: 'health',
    studioSection: 'addons',
  };

  if (head === 'workbench') {
    const rawModel = segments[1]
      ? decodeURIComponent(segments[1])
      : DEFAULT_MODEL;
    const resolvedModel =
      navToModel && navToModel[rawModel] ? navToModel[rawModel] : rawModel;
    return {
      ...base,
      surface: 'workbench',
      modelKey: resolvedModel,
      recordId: segments[2] ? decodeURIComponent(segments[2]) : null,
    };
  }

  if (head === 'canvas') {
    const lens = segments[1];
    const validLens: CanvasLens =
      lens === 'agent' ||
      lens === 'ontology' ||
      lens === 'org' ||
      lens === 'workflow'
        ? lens
        : 'workflow';
    return {
      ...base,
      surface: 'canvas',
      canvasLens: validLens,
    };
  }

  if (head === 'observatory') {
    const sec = segments[1];
    const validSec: ObservatorySection =
      sec === 'audit' ||
      sec === 'governance' ||
      sec === 'corpus' ||
      sec === 'health'
        ? sec
        : 'health';
    return {
      ...base,
      surface: 'observatory',
      observatorySection: validSec,
    };
  }

  if (head === 'studio') {
    const sec = segments[1];
    const validSec: StudioSection =
      sec === 'security' ||
      sec === 'automation' ||
      sec === 'presence' ||
      sec === 'addons'
        ? sec
        : 'addons';
    return {
      ...base,
      surface: 'studio',
      studioSection: validSec,
    };
  }

  return base;
}

export function serializeWorkspaceRoute(state: WorkspaceRouteState): string {
  const params = new URLSearchParams();
  if (state.orgId) params.set('org', state.orgId);
  if (state.workspaceId) params.set('ws', state.workspaceId);
  const qs = params.toString();
  const suffix = qs ? `?${qs}` : '';

  switch (state.surface) {
    case 'workbench': {
      const recPart = state.recordId
        ? `/${encodeURIComponent(state.recordId)}`
        : '';
      return `/workbench/${encodeURIComponent(state.modelKey)}${recPart}${suffix}`;
    }
    case 'canvas':
      return `/canvas/${state.canvasLens}${suffix}`;
    case 'observatory':
      return `/observatory/${state.observatorySection}${suffix}`;
    case 'studio':
      return `/studio/${state.studioSection}${suffix}`;
    case 'deck':
    default:
      return `/deck${suffix}`;
  }
}

export function mapLegacyNavToRoute(
  navId: NavSectionId,
  current: WorkspaceRouteState,
  navToModel: Record<string, string>,
): WorkspaceRouteState {
  if (navId === 'command-center') {
    return { ...current, surface: 'deck', recordId: null };
  }
  if (navId === 'observability') {
    return { ...current, surface: 'observatory', observatorySection: 'health' };
  }
  if (navId === 'audit') {
    return { ...current, surface: 'observatory', observatorySection: 'audit' };
  }
  if (navId === 'governance') {
    return {
      ...current,
      surface: 'observatory',
      observatorySection: 'governance',
    };
  }
  if (navId === 'corpus') {
    return { ...current, surface: 'observatory', observatorySection: 'corpus' };
  }
  if (navId === 'admin') {
    return { ...current, surface: 'studio', studioSection: 'security' };
  }
  const modelKey = navToModel[navId] || DEFAULT_MODEL;
  return {
    ...current,
    surface: 'workbench',
    modelKey,
    recordId: null,
  };
}
