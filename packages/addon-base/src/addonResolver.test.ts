import test from 'node:test';
import assert from 'node:assert/strict';
import { AddonModule, resolveAddonLoadOrder } from './index';

function makeStubAddon(name: string, depends: string[] = []): AddonModule {
  return {
    manifest: {
      name,
      displayName: name,
      version: '0.8.0',
      category: 'core',
      summary: `${name} stub`,
      depends,
      autoInstall: name === 'addon-base',
      models: [],
    },
    entities: [],
    models: [],
    navigation: [],
    seed: async () => {},
  };
}

test('resolveAddonLoadOrder boots addon-base before dependent addons across multi-level graph', () => {
  const addons = [
    makeStubAddon('addon-engineering', ['addon-base', 'addon-intelligence']),
    makeStubAddon('addon-intelligence', ['addon-base', 'addon-workflow']),
    makeStubAddon('addon-workflow', ['addon-base']),
    makeStubAddon('addon-base', []),
  ];

  const ordered = resolveAddonLoadOrder(addons).map((a) => a.manifest.name);
  assert.deepEqual(ordered, [
    'addon-base',
    'addon-workflow',
    'addon-intelligence',
    'addon-engineering',
  ]);
});

test('resolveAddonLoadOrder throws on missing dependency', () => {
  const addons = [makeStubAddon('addon-finance', ['addon-base'])];
  assert.throws(
    () => resolveAddonLoadOrder(addons),
    /depends on missing addon "addon-base"/,
  );
});

test('resolveAddonLoadOrder throws on circular dependency', () => {
  const addons = [
    makeStubAddon('addon-a', ['addon-b']),
    makeStubAddon('addon-b', ['addon-a']),
  ];
  assert.throws(
    () => resolveAddonLoadOrder(addons),
    /Circular addon dependency detected/,
  );
});
