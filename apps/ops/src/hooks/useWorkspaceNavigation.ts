import { useCallback, useEffect, useState } from 'react';
import type { OrganizationDto, WorkspaceDto } from '@craft/contract';
import {
  type AgentPresenceMode,
  PRESENCE_MODE_STORAGE_KEY,
  readStoredPresenceMode,
  type UiDensity,
  type UiThemeMode,
} from '@craft/ui';
import { apiClient } from '../lib/apiClient';
import {
  parseWorkspaceRoute,
  serializeWorkspaceRoute,
  type WorkspaceRouteState,
} from '../lib/workspaceRoute';
import {
  buildWorkspaceDomainFilter,
  resolveWorkspaceScope,
} from '../lib/workspaceScope';

const DENSITY_STORAGE_KEY = 'craft_ui_density';
const THEME_STORAGE_KEY = 'craft_ui_theme_mode';

function readStoredDensity(): UiDensity {
  try {
    return localStorage.getItem(DENSITY_STORAGE_KEY) === 'compact'
      ? 'compact'
      : 'comfortable';
  } catch {
    return 'comfortable';
  }
}

function readStoredThemeMode(): UiThemeMode {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'high-contrast'
      ? 'high-contrast'
      : 'standard';
  } catch {
    return 'standard';
  }
}

export function useWorkspaceNavigation(navToModel?: Record<string, string>) {
  const [route, setRoute] = useState<WorkspaceRouteState>(() =>
    parseWorkspaceRoute(window.location.pathname, window.location.search),
  );
  const [density, setDensity] = useState<UiDensity>(readStoredDensity);
  const [themeMode, setThemeMode] = useState<UiThemeMode>(readStoredThemeMode);
  const [presenceMode, setPresenceMode] = useState<AgentPresenceMode>(
    readStoredPresenceMode,
  );
  const [workspaceFilterEnabled, setWorkspaceFilterEnabled] = useState(true);

  const updateRoute = useCallback(
    (
      updater:
        | WorkspaceRouteState
        | ((prev: WorkspaceRouteState) => WorkspaceRouteState),
    ) => {
      setRoute((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        const serialized = serializeWorkspaceRoute(next);
        const currentUrl = `${window.location.pathname}${window.location.search}`;
        if (currentUrl !== serialized) {
          window.history.replaceState(null, '', serialized);
        }
        return next;
      });
    },
    [],
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(
        parseWorkspaceRoute(
          window.location.pathname,
          window.location.search,
          navToModel,
        ),
      );
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [navToModel]);

  const handleToggleDensity = useCallback(() => {
    setDensity((prev) => {
      const next: UiDensity = prev === 'compact' ? 'comfortable' : 'compact';
      try {
        localStorage.setItem(DENSITY_STORAGE_KEY, next);
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }, []);

  const handleToggleThemeMode = useCallback(() => {
    setThemeMode((prev) => {
      const next: UiThemeMode =
        prev === 'high-contrast' ? 'standard' : 'high-contrast';
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }, []);

  const handleChangePresenceMode = useCallback((nextMode: AgentPresenceMode) => {
    setPresenceMode(nextMode);
    try {
      localStorage.setItem(PRESENCE_MODE_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const resolveOrgFromSession = useCallback(
    (companyId: string) => {
      updateRoute((prev) =>
        prev.orgId === companyId ? prev : { ...prev, orgId: companyId },
      );
    },
    [updateRoute],
  );

  const handleSelectOrg = useCallback(
    (orgId: string, onFlushContext?: () => void) => {
      apiClient.setActiveCompanyId(orgId);
      onFlushContext?.();
      updateRoute((prev) => ({ ...prev, orgId, recordId: null }));
    },
    [updateRoute],
  );

  const handleSelectWorkspace = useCallback(
    (workspaceId: string) => {
      setWorkspaceFilterEnabled(true);
      updateRoute((prev) => ({ ...prev, workspaceId, recordId: null }));
    },
    [updateRoute],
  );

  const syncValidWorkspace = useCallback(
    (workspaces: WorkspaceDto[] | undefined) => {
      if (!workspaces?.length) return;
      if (!workspaces.some((w) => w.id === route.workspaceId)) {
        const nextWsId = workspaces[0].id;
        updateRoute((prev) => ({ ...prev, workspaceId: nextWsId }));
      }
    },
    [route.workspaceId, updateRoute],
  );

  const resolveScopeAndFilter = useCallback(
    (workspaces: WorkspaceDto[], modelKey: string | null) => {
      const scope = resolveWorkspaceScope(route.workspaceId, workspaces);
      const domainFilter =
        workspaceFilterEnabled && modelKey
          ? buildWorkspaceDomainFilter(scope, modelKey)
          : [];
      return { scope, domainFilter };
    },
    [route.workspaceId, workspaceFilterEnabled],
  );

  const findActiveOrg = useCallback(
    (organizations: OrganizationDto[] | undefined) => {
      if (!organizations?.length) return null;
      return (
        organizations.find((o) => o.id === route.orgId) ?? organizations[0]
      );
    },
    [route.orgId],
  );

  return {
    route,
    updateRoute,
    activeOrgId: route.orgId,
    activeWorkspaceId: route.workspaceId,
    density,
    themeMode,
    presenceMode,
    workspaceFilterEnabled,
    setWorkspaceFilterEnabled,
    handleToggleDensity,
    handleToggleThemeMode,
    handleChangePresenceMode,
    resolveOrgFromSession,
    handleSelectOrg,
    handleSelectWorkspace,
    syncValidWorkspace,
    resolveScopeAndFilter,
    findActiveOrg,
  };
}
