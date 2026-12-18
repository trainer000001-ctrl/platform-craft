export const colors = {
  surface: {
    canvas: '#07090E',
    base: '#0C0F17',
    elevated: '#121723',
    interactive: '#192030',
    overlay: 'rgba(10, 13, 20, 0.92)',
  },
  canvas: {
    void: '#07090E',
    obsidian: '#0B0D14',
    panel: '#0C0F17',
    elevated: '#121723',
    hover: '#192030',
  },
  border: {
    subtle: 'rgba(148, 163, 184, 0.14)',
    default: 'rgba(148, 163, 184, 0.24)',
    hairline: 'rgba(148, 163, 184, 0.18)',
    strong: 'rgba(226, 232, 240, 0.36)',
  },
  text: {
    primary: '#F4F7FB',
    secondary: '#A9B4C7',
    muted: '#8492A8',
    subtle: '#64748B',
    inverse: '#07090E',
  },
  accent: {
    primary: '#D4FF00',
    primaryHover: '#E2FF4D',
    telemetry: '#22D3EE',
    positive: '#34D399',
    warning: '#F59E0B',
    critical: '#FF2E7E',
    violet: '#A78BFA',
    lime: '#D4FF00',
    limeSoft: '#E2FF4D',
    cyan: '#22D3EE',
    magenta: '#FF2E7E',
    magentaBright: '#FF3CA6',
    amber: '#F59E0B',
    emerald: '#34D399',
  },
  focus: {
    ring: 'rgba(34, 211, 238, 0.85)',
    ringOffset: '#07090E',
  },
  selection: {
    background: 'rgba(212, 255, 0, 0.22)',
    text: '#F4F7FB',
  },
  states: {
    hover: 'rgba(25, 32, 48, 0.82)',
    active: 'rgba(34, 211, 238, 0.14)',
    selected: 'rgba(212, 255, 0, 0.12)',
    disabledOpacity: 0.45,
    successBg: 'rgba(52, 211, 153, 0.12)',
    warningBg: 'rgba(245, 158, 11, 0.12)',
    errorBg: 'rgba(255, 46, 126, 0.14)',
    glowPrimary: 'rgba(212, 255, 0, 0.55)',
    glowWarning: 'rgba(245, 158, 11, 0.55)',
    glowTelemetry: 'rgba(34, 211, 238, 0.45)',
  },
  chart: ['#D4FF00', '#22D3EE', '#34D399', '#F59E0B', '#A78BFA', '#FF2E7E'],
  layer: {
    intelligence: {
      border: '#FF2E7E',
      glow: 'rgba(255, 46, 126, 0.45)',
      surfaceFrom: 'rgba(61, 11, 43, 0.92)',
      surfaceVia: 'rgba(109, 16, 72, 0.9)',
    },
    execution: {
      border: '#22D3EE',
      glow: 'rgba(34, 211, 238, 0.42)',
      surfaceFrom: 'rgba(8, 46, 66, 0.92)',
      surfaceVia: 'rgba(12, 78, 110, 0.9)',
    },
    record: {
      border: '#F59E0B',
      glow: 'rgba(245, 158, 11, 0.42)',
      surfaceFrom: 'rgba(61, 37, 6, 0.92)',
      surfaceVia: 'rgba(107, 62, 7, 0.9)',
    },
  },
} as const;

export const typography = {
  fontFamily: {
    display: '"Chakra Petch", ui-sans-serif, system-ui, sans-serif',
    sans: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  },
  scale: {
    display: '2.25rem',
    hero: '2.25rem',
    h1: '1.5rem',
    h2: '0.875rem',
    body: '0.8125rem',
    caption: '0.6875rem',
    micro: '0.625rem',
  },
  lineHeight: {
    tight: 1.2,
    snug: 1.35,
    normal: 1.5,
  },
  weight: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
} as const;

export const geometry = {
  radius: {
    sm: '4px',
    md: '6px',
    lg: '8px',
  },
  borderWidth: {
    hairline: '1px',
    focus: '2px',
  },
  elevation: {
    surface: '0 8px 24px rgba(0, 0, 0, 0.35)',
    overlay: '0 20px 50px rgba(0, 0, 0, 0.65)',
  },
  chamfer: {
    panel:
      'polygon(12px 0%, calc(100% - 12px) 0%, 100% 12px, 100% calc(100% - 12px), calc(100% - 12px) 100%, 12px 100%, 0% calc(100% - 12px), 0% 12px)',
    card:
      'polygon(10px 0%, calc(100% - 10px) 0%, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0% calc(100% - 10px), 0% 10px)',
    sm:
      'polygon(7px 0%, calc(100% - 7px) 0%, 100% 7px, 100% calc(100% - 7px), calc(100% - 7px) 100%, 7px 100%, 0% calc(100% - 7px), 0% 7px)',
  },
  scaleSpacing: {
    1: '0.25rem',
    2: '0.5rem',
    3: '0.75rem',
    4: '1rem',
    5: '1.25rem',
    6: '1.5rem',
    8: '2rem',
  },
  zIndex: {
    base: 1,
    sticky: 20,
    rail: 30,
    drawer: 40,
    modal: 50,
    popover: 60,
  },
  spacing: {
    railCollapsed: '64px',
    railExpanded: '216px',
    inspectorWidth: '380px',
    inspectorExpanded: '520px',
    sidebarWidth: '216px',
    rightRailWidth: '380px',
    topBarHeight: '48px',
  },
} as const;

export const motion = {
  easeSettle: 'cubic-bezier(0.16, 1, 0.3, 1)',
  durationFastMs: 150,
  durationNormalMs: 220,
} as const;

export const designTokens = {
  colors,
  typography,
  geometry,
  motion,
} as const;

export type DesignTokens = typeof designTokens;
