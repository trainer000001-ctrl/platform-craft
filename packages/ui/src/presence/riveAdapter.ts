export interface OptionalRiveLoadResult {
  available: boolean;
  reason?: string;
}

export interface OptionalRiveMountOptions {
  src?: string;
  stateMachine?: string;
  canvas?: HTMLCanvasElement | null;
}

/**
 * Validates that any optional Rive animation asset is strictly self-hosted
 * inside the CRAFT bundle or origin rather than fetched from untrusted CDNs.
 */
export function isValidSelfHostedRiveUrl(src: string | undefined): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  if (!trimmed.endsWith('.riv')) return false;
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('./assets/')) {
    return true;
  }
  return false;
}

/**
 * Optional Tier-2 Rive seam (ADR-0011). Keeps zero WASM / binary overhead
 * in the default CRAFT bundle until a self-hosted .riv asset and optional
 * runtime package are explicitly enabled.
 */
export async function loadOptionalRivePlayer(
  options: OptionalRiveMountOptions,
): Promise<OptionalRiveLoadResult> {
  if (!isValidSelfHostedRiveUrl(options.src)) {
    return {
      available: false,
      reason: 'Tier-1 SVG+Motion fallback active (no self-hosted .riv asset configured).',
    };
  }
  if (!options.canvas) {
    return {
      available: false,
      reason: 'Target canvas element not mounted.',
    };
  }
  return {
    available: false,
    reason: 'Optional @rive-app/canvas runtime is not bundled; using Tier-1 SVG+Motion steward.',
  };
}
