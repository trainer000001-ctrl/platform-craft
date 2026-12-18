import { useCallback, useEffect, useState } from 'react';
import type { AuthSessionDto, AuthStatusDto } from '@craft/contract';
import { apiClient } from '../lib/apiClient';

export interface UseAuthSessionOptions {
  onOrgResolved: (companyId: string) => void;
  onSessionCleared: () => void;
}

export function useAuthSession({
  onOrgResolved,
  onSessionCleared,
}: UseAuthSessionOptions) {
  const [authStatus, setAuthStatus] = useState<AuthStatusDto | null>(null);
  const [session, setSession] = useState<AuthSessionDto | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshAuthStatus = useCallback(async () => {
    const status = await apiClient.getAuthStatus();
    setAuthStatus(status);
    if (status.authenticated && status.user && status.env) {
      setSession((prev) =>
        prev ?? {
          token: apiClient.getSessionToken() ?? '',
          expiresAt: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
          user: status.user!,
          env: status.env!,
        },
      );
      apiClient.setActiveCompanyId(status.env.companyId);
      onOrgResolved(status.env.companyId);
    }
  }, [onOrgResolved]);

  useEffect(() => {
    apiClient.setOnUnauthorized(() => {
      apiClient.setSessionToken(null);
      setSession(null);
      onSessionCleared();
      void refreshAuthStatus().catch(() => {});
    });
    return () => apiClient.setOnUnauthorized(null);
  }, [onSessionCleared, refreshAuthStatus]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const status = await apiClient.getAuthStatus();
        if (cancelled) return;
        setAuthStatus(status);
        if (status.authenticated && status.user && status.env) {
          setSession({
            token: apiClient.getSessionToken() ?? '',
            expiresAt: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
            user: status.user,
            env: status.env,
          });
          apiClient.setActiveCompanyId(status.env.companyId);
          onOrgResolved(status.env.companyId);
        }
      } catch (err) {
        if (!cancelled) {
          setAuthError(
            err instanceof Error
              ? err.message
              : 'Failed to connect to CRAFT API kernel.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [onOrgResolved]);

  const handleAuthenticated = useCallback(
    (nextSession: AuthSessionDto) => {
      apiClient.setSessionToken(nextSession.token);
      apiClient.setActiveCompanyId(nextSession.env.companyId);
      onOrgResolved(nextSession.env.companyId);
      setSession(nextSession);
      setAuthError(null);
    },
    [onOrgResolved],
  );

  const handleLogout = useCallback(async () => {
    await apiClient.logout().catch(() => {});
    setSession(null);
    onSessionCleared();
    await refreshAuthStatus().catch(() => {});
  }, [onSessionCleared, refreshAuthStatus]);

  return {
    authStatus,
    session,
    authError,
    handleAuthenticated,
    handleLogout,
  };
}
