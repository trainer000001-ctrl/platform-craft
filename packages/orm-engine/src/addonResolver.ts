import type { AddonModule } from './types';

/**
 * Odoo-style topological dependency resolver (Kahn's algorithm).
 * Guarantees that every addon's declared `depends` boot before it,
 * throwing deterministic errors on missing dependencies or cycles.
 */
export function resolveAddonLoadOrder(addons: AddonModule[]): AddonModule[] {
  const byName = new Map<string, AddonModule>();
  for (const addon of addons) {
    const name = addon.manifest.name;
    if (byName.has(name)) {
      throw new Error(`Duplicate addon registered: "${name}"`);
    }
    byName.set(name, addon);
  }

  const inDegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();

  for (const addon of addons) {
    const name = addon.manifest.name;
    inDegree.set(name, 0);
    dependents.set(name, []);
  }

  for (const addon of addons) {
    const name = addon.manifest.name;
    for (const dep of addon.manifest.depends) {
      if (!byName.has(dep)) {
        throw new Error(
          `Addon "${name}" depends on missing addon "${dep}".`,
        );
      }
      dependents.get(dep)!.push(name);
      inDegree.set(name, (inDegree.get(name) ?? 0) + 1);
    }
  }

  const queue = Array.from(inDegree.entries())
    .filter(([, deg]) => deg === 0)
    .map(([name]) => name)
    .sort();

  const ordered: AddonModule[] = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    ordered.push(byName.get(current)!);

    const nextDeps = (dependents.get(current) ?? []).sort();
    for (const dependent of nextDeps) {
      const nextDeg = (inDegree.get(dependent) ?? 1) - 1;
      inDegree.set(dependent, nextDeg);
      if (nextDeg === 0) {
        queue.push(dependent);
        queue.sort();
      }
    }
  }

  if (ordered.length !== addons.length) {
    const unresolved = addons
      .map((a) => a.manifest.name)
      .filter((name) => !ordered.some((o) => o.manifest.name === name));
    throw new Error(
      `Circular addon dependency detected involving: ${unresolved.join(', ')}`,
    );
  }

  return ordered;
}
