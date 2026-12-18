import React, { useEffect, useState } from 'react';
import type {
  InspectorTarget,
  NotificationDto,
  OrganizationDto,
  ResUserDto,
  SurfaceId,
  WorkspaceDto,
} from '@craft/contract';
import {
  CommandPalette,
  type CommandPaletteEntry,
} from '../primitives/CommandPalette';
import {
  ContextualInspectorDrawer,
} from './ContextualInspectorDrawer';
import { SurfaceRail } from './SurfaceRail';
import {
  TopContextBar,
  type UiDensity,
  type UiThemeMode,
} from './TopContextBar';

export interface WorkspaceShellProps {
  version: string;
  activeSurface: SurfaceId;
  onSelectSurface: (surface: SurfaceId) => void;
  organizations: OrganizationDto[];
  activeOrg: OrganizationDto;
  onSelectOrg: (orgId: string) => void;
  workspaces: WorkspaceDto[];
  activeWorkspaceId: string;
  onSelectWorkspace: (workspaceId: string) => void;
  onOpenCreateWorkspace: () => void;
  notifications: NotificationDto[];
  onMarkAllRead: () => void;
  currentUser: ResUserDto;
  onLogout: () => void;
  onResetDemoData?: () => void;
  commandEntries: CommandPaletteEntry[];
  onSelectCommand: (entry: CommandPaletteEntry) => void;
  commandPaletteOpen?: boolean;
  onCommandPaletteOpenChange?: (open: boolean) => void;
  inspectorTarget: InspectorTarget | null;
  inspectorTitle: string;
  inspectorSubtitle?: string;
  onCloseInspector: () => void;
  onToggleCoPilot: () => void;
  inspectorContent: React.ReactNode;
  density: UiDensity;
  onToggleDensity: () => void;
  themeMode: UiThemeMode;
  onToggleThemeMode: () => void;
  children: React.ReactNode;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  version,
  activeSurface,
  onSelectSurface,
  organizations,
  activeOrg,
  onSelectOrg,
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  onOpenCreateWorkspace,
  notifications,
  onMarkAllRead,
  currentUser,
  onLogout,
  onResetDemoData,
  commandEntries,
  onSelectCommand,
  commandPaletteOpen,
  onCommandPaletteOpenChange,
  inspectorTarget,
  inspectorTitle,
  inspectorSubtitle,
  onCloseInspector,
  onToggleCoPilot,
  inspectorContent,
  density,
  onToggleDensity,
  themeMode,
  onToggleThemeMode,
  children,
}) => {
  const [railExpanded, setRailExpanded] = useState(false);
  const [internalPaletteOpen, setInternalPaletteOpen] = useState(false);

  const isPaletteOpen = commandPaletteOpen ?? internalPaletteOpen;
  const setPaletteOpen = onCommandPaletteOpenChange ?? setInternalPaletteOpen;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(!isPaletteOpen);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        onToggleCoPilot();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName ?? '';
      const isEditing =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        (e.target as HTMLElement | null)?.isContentEditable;
      if (!isEditing && e.key === '[') {
        e.preventDefault();
        setRailExpanded((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPaletteOpen, setPaletteOpen, onToggleCoPilot]);

  return (
    <div
      data-density={density}
      data-theme={themeMode}
      className="min-h-screen flex flex-col bg-[var(--craft-surface-canvas)] text-[var(--craft-text-primary)] cyber-grid-bg"
    >
      <TopContextBar
        version={version}
        organizations={organizations}
        activeOrg={activeOrg}
        onSelectOrg={onSelectOrg}
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspaceId}
        onSelectWorkspace={onSelectWorkspace}
        onOpenCreateWorkspace={onOpenCreateWorkspace}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        notifications={notifications}
        onMarkAllRead={onMarkAllRead}
        inspectorOpen={Boolean(inspectorTarget)}
        onToggleCoPilot={onToggleCoPilot}
        density={density}
        onToggleDensity={onToggleDensity}
        themeMode={themeMode}
        onToggleThemeMode={onToggleThemeMode}
        onResetDemoData={onResetDemoData}
        currentUser={currentUser}
        onLogout={onLogout}
      />

      <div className="flex flex-1 min-h-0">
        <SurfaceRail
          activeSurface={activeSurface}
          onSelectSurface={onSelectSurface}
          expanded={railExpanded}
          onToggleExpand={() => setRailExpanded((prev) => !prev)}
        />

        <main
          id="craft-primary-stage"
          className="flex-1 min-w-0 p-3 sm:p-5 pb-20 md:pb-6 overflow-x-hidden"
        >
          {children}
        </main>

        <ContextualInspectorDrawer
          target={inspectorTarget}
          title={inspectorTitle}
          subtitle={inspectorSubtitle}
          onClose={onCloseInspector}
        >
          {inspectorContent}
        </ContextualInspectorDrawer>
      </div>

      <CommandPalette
        open={isPaletteOpen}
        onOpenChange={setPaletteOpen}
        entries={commandEntries}
        onSelect={onSelectCommand}
      />
    </div>
  );
};
