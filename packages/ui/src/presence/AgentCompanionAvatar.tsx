import React from 'react';
import { m } from 'motion/react';

export type AgentPresenceState =
  | 'idle'
  | 'thinking'
  | 'working'
  | 'verified'
  | 'alert';

export type AgentPresenceMode = 'illustrated' | 'monogram' | 'minimal';

export interface AgentCompanionAvatarProps {
  name?: string;
  state?: AgentPresenceState;
  mode?: AgentPresenceMode;
  size?: 'sm' | 'md' | 'lg';
  accent?: 'primary' | 'telemetry' | 'positive' | 'warning';
  decorative?: boolean;
  className?: string;
}

const SIZE_PX: Record<NonNullable<AgentCompanionAvatarProps['size']>, number> = {
  sm: 32,
  md: 44,
  lg: 64,
};

const ACCENT_COLOR: Record<
  NonNullable<AgentCompanionAvatarProps['accent']>,
  string
> = {
  primary: 'var(--craft-accent-primary)',
  telemetry: 'var(--craft-accent-telemetry)',
  positive: 'var(--craft-accent-positive)',
  warning: 'var(--craft-accent-warning)',
};

const STATE_ACCENT: Partial<Record<AgentPresenceState, string>> = {
  verified: 'var(--craft-accent-positive)',
  alert: 'var(--craft-accent-critical)',
};

export const PRESENCE_MODE_STORAGE_KEY = 'craft_presence_mode';

export function readStoredPresenceMode(): AgentPresenceMode {
  try {
    const raw = localStorage.getItem(PRESENCE_MODE_STORAGE_KEY);
    if (raw === 'monogram' || raw === 'minimal' || raw === 'illustrated') {
      return raw;
    }
    return 'illustrated';
  } catch {
    return 'illustrated';
  }
}

function resolveInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export const AgentCompanionAvatar: React.FC<AgentCompanionAvatarProps> = ({
  name = 'CRAFT Steward',
  state = 'idle',
  mode,
  size = 'md',
  accent = 'telemetry',
  decorative = false,
  className = '',
}) => {
  const px = SIZE_PX[size];
  const resolvedMode = mode ?? readStoredPresenceMode();
  const activeColor = STATE_ACCENT[state] ?? ACCENT_COLOR[accent];
  const initials = resolveInitials(name);

  const label = `${name} (${state} state)`;
  const a11yProps = decorative
    ? { 'aria-hidden': true as const }
    : { role: 'img' as const, 'aria-label': label };

  if (resolvedMode === 'minimal') {
    return (
      <span
        {...a11yProps}
        data-presence-state={state}
        data-presence-mode="minimal"
        style={{ width: px, height: px }}
        className={`inline-flex items-center justify-center rounded-md border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] shrink-0 ${className}`}
      >
        <m.span
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: activeColor }}
          animate={
            state === 'thinking' || state === 'working'
              ? { scale: [1, 1.35, 1], opacity: [0.75, 1, 0.75] }
              : { scale: 1, opacity: 1 }
          }
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        />
      </span>
    );
  }

  if (resolvedMode === 'monogram') {
    return (
      <span
        {...a11yProps}
        data-presence-state={state}
        data-presence-mode="monogram"
        style={{ width: px, height: px, borderColor: activeColor }}
        className={`inline-flex items-center justify-center rounded-lg border bg-[var(--craft-surface-elevated)] font-[var(--craft-font-display)] font-bold text-xs tracking-wider text-[var(--craft-text-primary)] shrink-0 ${className}`}
      >
        {initials}
      </span>
    );
  }

  return (
    <svg
      {...a11yProps}
      data-presence-state={state}
      data-presence-mode="illustrated"
      width={px}
      height={px}
      viewBox="0 0 64 64"
      fill="none"
      className={`shrink-0 ${className}`}
    >
      {/* Outer hexagonal chassis */}
      <polygon
        points="32,3 57,17 57,47 32,61 7,47 7,17"
        fill="var(--craft-surface-base)"
        stroke={activeColor}
        strokeWidth="2"
      />
      {/* Subtle geometric telemetry ring */}
      <m.circle
        cx="32"
        cy="32"
        r="21"
        stroke={activeColor}
        strokeOpacity="0.4"
        strokeWidth="1.2"
        strokeDasharray="6 5"
        animate={
          state === 'working' || state === 'thinking'
            ? { rotate: 360 }
            : { rotate: 0 }
        }
        style={{ originX: '32px', originY: '32px' }}
        transition={{
          duration: state === 'working' ? 4 : 7,
          repeat: Infinity,
          ease: 'linear',
        }}
      />
      {/* Steward visor dome */}
      <path
        d="M20 26 C20 19, 44 19, 44 26 L44 37 C44 43, 39 46, 32 46 C25 46, 20 43, 20 37 Z"
        fill="var(--craft-surface-elevated)"
        stroke="var(--craft-border-strong)"
        strokeWidth="1.4"
      />
      {/* Visor faceplate */}
      <rect
        x="23"
        y="25"
        width="18"
        height="8"
        rx="3"
        fill="var(--craft-surface-canvas)"
        stroke={activeColor}
        strokeWidth="1.1"
      />
      {/* Dual optic eyes */}
      <m.circle
        cx="28"
        cy="29"
        r="1.9"
        fill={activeColor}
        animate={
          state === 'thinking'
            ? { cx: [27, 29, 27] }
            : state === 'idle'
              ? { opacity: [0.85, 1, 0.85] }
              : { opacity: 1 }
        }
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
      />
      <m.circle
        cx="36"
        cy="29"
        r="1.9"
        fill={activeColor}
        animate={
          state === 'thinking'
            ? { cx: [35, 37, 35] }
            : state === 'idle'
              ? { opacity: [0.85, 1, 0.85] }
              : { opacity: 1 }
        }
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
      />
      {/* Status pulse bar */}
      {state === 'verified' ? (
        <path
          d="M27 39 L30.5 42.5 L37.5 35.5"
          stroke="var(--craft-accent-positive)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <m.rect
          x="26"
          y="38"
          width="12"
          height="2.5"
          rx="1.25"
          fill={activeColor}
          animate={
            state === 'working' || state === 'alert'
              ? { opacity: [0.45, 1, 0.45] }
              : { opacity: 0.85 }
          }
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
    </svg>
  );
};
