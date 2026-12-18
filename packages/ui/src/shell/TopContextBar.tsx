import React, { useMemo, useRef, useState } from 'react';
import {
  Bell,
  Building2,
  CheckCheck,
  Contrast,
  FolderKanban,
  LogOut,
  Plus,
  RotateCcw,
  Rows3,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import { Button as AriaButton } from 'react-aria-components';
import type {
  NotificationDto,
  OrganizationDto,
  ResUserDto,
  WorkspaceDto,
} from '@craft/contract';
import { CraftHexLogo } from '../primitives/CraftLogo';
import { CraftMenu, CraftPopover } from '../primitives/AccessibleOverlays';

export type UiDensity = 'comfortable' | 'compact';
export type UiThemeMode = 'standard' | 'high-contrast';

export interface TopContextBarProps {
  version: string;
  organizations: OrganizationDto[];
  activeOrg: OrganizationDto;
  onSelectOrg: (orgId: string) => void;
  workspaces: WorkspaceDto[];
  activeWorkspaceId: string;
  onSelectWorkspace: (workspaceId: string) => void;
  onOpenCreateWorkspace: () => void;
  onOpenCommandPalette: () => void;
  notifications: NotificationDto[];
  onMarkAllRead: () => void;
  inspectorOpen: boolean;
  onToggleCoPilot: () => void;
  density: UiDensity;
  onToggleDensity: () => void;
  themeMode: UiThemeMode;
  onToggleThemeMode: () => void;
  onResetDemoData?: () => void;
  currentUser: ResUserDto;
  onLogout: () => void;
}

export const TopContextBar: React.FC<TopContextBarProps> = ({
  version,
  organizations,
  activeOrg,
  onSelectOrg,
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  onOpenCreateWorkspace,
  onOpenCommandPalette,
  notifications,
  onMarkAllRead,
  inspectorOpen,
  onToggleCoPilot,
  density,
  onToggleDensity,
  themeMode,
  onToggleThemeMode,
  onResetDemoData,
  currentUser,
  onLogout,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const notifTriggerRef = useRef<HTMLButtonElement>(null);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const effectiveWorkspaceValue = useMemo(() => {
    if (workspaces.some((w) => w.id === activeWorkspaceId)) {
      return activeWorkspaceId;
    }
    return workspaces[0]?.id ?? 'company';
  }, [workspaces, activeWorkspaceId]);

  const userMenuItems = [
    {
      id: 'toggle-density',
      label:
        density === 'compact'
          ? 'Density: Compact (Switch to Comfortable)'
          : 'Density: Comfortable (Switch to Compact)',
      icon: (
        <Rows3 className="w-3.5 h-3.5 text-[var(--craft-accent-telemetry)]" />
      ),
    },
    {
      id: 'toggle-contrast',
      label:
        themeMode === 'high-contrast'
          ? 'Contrast: High (Switch to Standard)'
          : 'Contrast: Standard (Switch to High)',
      icon: (
        <Contrast className="w-3.5 h-3.5 text-[var(--craft-accent-primary)]" />
      ),
    },
    ...(onResetDemoData
      ? [
          {
            id: 'reset-demo',
            label: 'Reset Demo Workspace Data',
            description: `CRAFT Kernel v${version}`,
            icon: (
              <RotateCcw className="w-3.5 h-3.5 text-[var(--craft-accent-warning)]" />
            ),
          },
        ]
      : []),
    {
      id: 'sign-out',
      label: 'Sign Out',
      description: currentUser.login,
      icon: (
        <LogOut className="w-3.5 h-3.5 text-[var(--craft-accent-critical)]" />
      ),
      destructive: true,
    },
  ];

  return (
    <header className="sticky top-0 z-30 h-12 px-2.5 sm:px-4 border-b border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] flex items-center justify-between gap-2">
      {/* Left: Brand Lockup + Org Switcher + Functional Workspace Scope Switcher */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <CraftHexLogo size={24} glow />
          <span className="hidden sm:inline font-[var(--craft-font-display)] font-bold text-sm tracking-[0.14em] text-[var(--craft-text-primary)]">
            CRAFT
          </span>
        </div>

        <span
          aria-hidden="true"
          className="hidden sm:inline text-[var(--craft-border-default)]"
        >
          /
        </span>

        {/* Organization Switcher */}
        <label className="sr-only" htmlFor="craft-org-select">
          Active Organization
        </label>
        <div className="flex items-center gap-1 sm:gap-1.5 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] px-1.5 sm:px-2 py-1 min-w-0 overflow-hidden">
          <Building2
            className="w-3.5 h-3.5 text-[var(--craft-accent-primary)] shrink-0"
            aria-hidden="true"
          />
          <select
            id="craft-org-select"
            aria-label="Active Organization"
            value={activeOrg.id}
            onChange={(e) => onSelectOrg(e.target.value)}
            className="bg-transparent text-xs font-semibold text-[var(--craft-text-primary)] focus:outline-none cursor-pointer max-w-[76px] sm:max-w-[165px] truncate"
          >
            {organizations.map((org) => (
              <option
                key={org.id}
                value={org.id}
                className="bg-[var(--craft-surface-base)] text-[var(--craft-text-primary)]"
              >
                {org.name}
              </option>
            ))}
          </select>
        </div>

        {/* Functional Workspace Scope Switcher */}
        <label className="sr-only" htmlFor="craft-workspace-select">
          Active Workspace Scope
        </label>
        <div className="flex items-center gap-1 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] px-1.5 sm:px-2 py-1 min-w-0 overflow-hidden">
          <FolderKanban
            className="w-3.5 h-3.5 text-[var(--craft-accent-telemetry)] shrink-0"
            aria-hidden="true"
          />
          <select
            id="craft-workspace-select"
            aria-label="Active Workspace Scope"
            value={effectiveWorkspaceValue}
            onChange={(e) => onSelectWorkspace(e.target.value)}
            className="bg-transparent text-xs font-medium text-[var(--craft-text-secondary)] focus:outline-none cursor-pointer max-w-[68px] sm:max-w-[140px] truncate"
          >
            {workspaces.length === 0 ? (
              <option
                value="company"
                className="bg-[var(--craft-surface-base)] text-[var(--craft-text-primary)]"
              >
                Company
              </option>
            ) : (
              workspaces.map((ws) => (
                <option
                  key={ws.id}
                  value={ws.id}
                  className="bg-[var(--craft-surface-base)] text-[var(--craft-text-primary)]"
                >
                  {ws.name}
                </option>
              ))
            )}
          </select>
          <button
            type="button"
            onClick={onOpenCreateWorkspace}
            aria-label="Create workspace"
            title="Create workspace"
            className="hidden sm:inline-flex p-0.5 rounded text-[var(--craft-text-muted)] hover:text-[var(--craft-accent-primary)] hover:bg-[var(--craft-surface-interactive)] transition-colors shrink-0"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Center: Command Palette Launcher */}
      <button
        type="button"
        onClick={onOpenCommandPalette}
        aria-label="Open Command Palette"
        className="hidden md:flex items-center justify-between gap-3 w-full max-w-xs lg:max-w-sm px-3 py-1.5 rounded border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] text-xs text-[var(--craft-text-secondary)] transition-colors"
      >
        <span className="flex items-center gap-2 truncate">
          <Search
            className="w-3.5 h-3.5 text-[var(--craft-accent-primary)] shrink-0"
            aria-hidden="true"
          />
          <span className="truncate">Command Deck, Workbench, Agent...</span>
        </span>
        <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--craft-surface-base)] border border-[color:var(--craft-border-subtle)] text-[var(--craft-text-muted)] shrink-0">
          ⌘K
        </kbd>
      </button>

      {/* Right: Mobile Search + Alerts Popover + AI Co-Pilot Drawer + User Menu */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Search Command Palette"
          className="md:hidden p-2 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]"
        >
          <Search className="w-3.5 h-3.5" />
        </button>

        {/* Notifications Popover */}
        <button
          ref={notifTriggerRef}
          type="button"
          onClick={() => setNotifOpen((prev) => !prev)}
          aria-label={`Notifications (${unreadCount} unread)`}
          aria-expanded={notifOpen}
          className="relative p-2 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)] transition-colors"
        >
          <Bell className="w-3.5 h-3.5" />
          {unreadCount > 0 && (
            <span
              data-testid="unread-notification-count"
              className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[var(--craft-accent-critical)] text-[var(--craft-text-primary)] font-mono text-[9px] font-bold flex items-center justify-center tabular-nums"
            >
              {unreadCount}
            </span>
          )}
        </button>

        <CraftPopover
          open={notifOpen}
          onOpenChange={setNotifOpen}
          triggerRef={notifTriggerRef}
          ariaLabel="Notifications"
          className="w-80 max-w-[92vw] p-3 space-y-2.5"
        >
          <div className="flex items-center justify-between border-b border-[color:var(--craft-border-subtle)] pb-2">
            <span className="font-[var(--craft-font-display)] font-bold text-xs text-[var(--craft-text-primary)]">
              Operational Alerts
            </span>
            <button
              type="button"
              onClick={() => {
                onMarkAllRead();
                setNotifOpen(false);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--craft-accent-telemetry)] hover:underline"
            >
              <CheckCheck className="w-3 h-3" />
              <span>Mark all read</span>
            </button>
          </div>
          <div className="max-h-64 overflow-y-auto space-y-1.5">
            {notifications.length === 0 ? (
              <div className="py-4 text-center text-xs text-[var(--craft-text-muted)]">
                All systems nominal. Zero alerts queued.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-2 rounded border text-xs ${
                    n.read
                      ? 'border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] text-[var(--craft-text-muted)]'
                      : 'border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] text-[var(--craft-text-primary)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold truncate">{n.title}</span>
                    <span className="font-mono text-[10px] text-[var(--craft-text-muted)] shrink-0">
                      {n.time}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--craft-text-secondary)] mt-0.5 leading-snug">
                    {n.detail}
                  </p>
                </div>
              ))
            )}
          </div>
        </CraftPopover>

        {/* Global Co-Pilot / Inspector Trigger */}
        <button
          type="button"
          onClick={onToggleCoPilot}
          aria-pressed={inspectorOpen}
          aria-label="Toggle Agent Co-Pilot Inspector"
          className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded border text-xs font-semibold transition-colors ${
            inspectorOpen
              ? 'border-[color:var(--craft-accent-primary)] bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)]'
              : 'border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] text-[var(--craft-text-primary)] hover:border-[color:var(--craft-accent-telemetry)]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden lg:inline">Co-Pilot</span>
        </button>

        {/* Compact User Session & Preferences Menu */}
        <CraftMenu
          ariaLabel="User session and display preferences"
          trigger={
            <AriaButton
              aria-label={`Account menu (${currentUser.name})`}
              className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] text-xs text-[var(--craft-text-primary)] transition-colors cursor-pointer"
            >
              <User className="w-3.5 h-3.5 text-[var(--craft-accent-telemetry)] shrink-0" />
              <span className="hidden xl:inline max-w-[110px] truncate font-medium">
                {currentUser.name}
              </span>
            </AriaButton>
          }
          items={userMenuItems}
          onAction={(actionId) => {
            if (actionId === 'toggle-density') onToggleDensity();
            if (actionId === 'toggle-contrast') onToggleThemeMode();
            if (actionId === 'reset-demo' && onResetDemoData) onResetDemoData();
            if (actionId === 'sign-out') onLogout();
          }}
        />
      </div>
    </header>
  );
};
