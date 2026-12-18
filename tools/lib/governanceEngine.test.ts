import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  auditDocsAndAdrs,
  buildDocsIndex,
  buildWorkspaceCorpusOverview,
  checkImportBoundaries,
  checkUiTokenHygiene,
  extractImportSpecifiers,
  loadAndValidatePlanTasks,
  loadGovernancePolicy,
  resolveConfinedPath,
} from './governanceEngine';

test('extractImportSpecifiers parses ES imports and re-exports accurately', () => {
  const code = `
    import React from 'react';
    import type { Foo } from '@craft/contract';
    import { createApiRouter } from '@craft/api';
    export * from './local';
  `;
  const specs = extractImportSpecifiers(code);
  assert.deepEqual(specs, ['react', '@craft/contract', '@craft/api', './local']);
});

test('resolveConfinedPath blocks directory traversal outside workspace root', () => {
  const root = process.cwd();
  assert.throws(() => resolveConfinedPath(root, '../../etc/passwd'), /escapes workspace boundary/);
  const ok = resolveConfinedPath(root, 'governance/policy.json');
  assert.ok(ok.endsWith(path.join('governance', 'policy.json')));
});

test('checkImportBoundaries detects forbidden cross-layer imports in isolated temp workspace', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'craft-gov-'));
  try {
    fs.mkdirSync(path.join(tmpRoot, 'apps/ops/src'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpRoot, 'apps/ops/src/bad.ts'),
      `import { AddonKernel } from '@craft/api';\nexport const x = AddonKernel;\n`,
      'utf8',
    );
    const policy = loadGovernancePolicy(process.cwd());
    const result = checkImportBoundaries(tmpRoot, policy);
    assert.equal(result.passed, false);
    assert.ok(result.violations.some((v) => v.includes('[BR-001]') && v.includes('@craft/api')));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('auditDocsAndAdrs rejects missing frontmatter, missing ADR sections, TBD placeholders, broken links, and fake IDs', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'craft-docs-audit-'));
  try {
    fs.mkdirSync(path.join(tmpRoot, 'docs/adr'), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, 'governance/plans'), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, 'governance/tasks'), { recursive: true });
    fs.copyFileSync(
      path.join(process.cwd(), 'governance/plans/PLAN-2026-008.json'),
      path.join(tmpRoot, 'governance/plans/PLAN-2026-008.json'),
    );

    const filler = Array(115).fill('architecture').join(' ');

    // 1. ADR missing frontmatter and References section
    fs.writeFileSync(
      path.join(tmpRoot, 'docs/adr/ADR-0001-no-frontmatter.md'),
      `# Missing Frontmatter ADR\n\n## Context\n${filler}\n\n## Decision\nWe decide.\n\n## Consequences\nGood.\n`,
      'utf8',
    );

    // 2. Doc with TBD placeholder, broken link, and fabricated QUR/PLAN/ONT IDs
    fs.writeFileSync(
      path.join(tmpRoot, 'docs/bad-guide.md'),
      `---
id: DOC-BAD-GUIDE
title: Broken Sample Documentation Guide
category: guide
status: Draft
owner: Test Agent
updatedAt: 2026-12-18T02:40:00Z
planRefs: ["PLAN-9999-999"]
adrRefs: ["ADR-9999"]
corpusAnchors: ["QUR-999-999"]
ontologyNodes: ["ONT-FAKE"]
---

# Bad Guide

## Overview
${filler} TBD later. See [Missing File](./does-not-exist.md).

## Details
Another section explaining details cleanly.
`,
      'utf8',
    );

    const report = auditDocsAndAdrs(tmpRoot);
    assert.equal(report.valid, false);
    assert.equal(report.adrsChecked, 1);
    assert.equal(report.adrsPassed, 0);
    assert.equal(report.docsChecked, 1);
    assert.equal(report.docsPassed, 0);

    const adrItem = report.items.find((i) => i.kind === 'adr');
    assert.ok(adrItem);
    assert.ok(adrItem.errors.some((e) => e.includes('YAML frontmatter')));
    assert.equal(adrItem.requiredSectionsOk, false);

    const docItem = report.items.find((i) => i.kind === 'doc');
    assert.ok(docItem);
    assert.equal(docItem.placeholdersOk, false);
    assert.equal(docItem.linksOk, false);
    assert.ok(docItem.errors.some((e) => e.includes('PLAN-9999-999')));
    assert.ok(docItem.errors.some((e) => e.includes('ADR-9999')));
    assert.ok(docItem.errors.some((e) => e.includes('QUR-999-999')));
    assert.ok(docItem.errors.some((e) => e.includes('ONT-FAKE')));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('real workspace passes governance boundaries, Plan-Task integrity, Divine Corpus scoring, Docs Index, and Docs/ADR Schema Audit', () => {
  const root = process.cwd();
  const policy = loadGovernancePolicy(root);
  const boundaries = checkImportBoundaries(root, policy);
  assert.equal(boundaries.passed, true, boundaries.violations.join('\n'));

  const planTasks = loadAndValidatePlanTasks(root);
  assert.equal(planTasks.integrity.valid, true, planTasks.integrity.errors.join('\n'));
  assert.ok(planTasks.plans.length >= 8);
  assert.ok(planTasks.tasks.length >= 25);

  const corpusOverview = buildWorkspaceCorpusOverview(root);
  assert.equal(
    corpusOverview.verification.valid,
    true,
    corpusOverview.verification.errors.join('\n'),
  );
  assert.equal(corpusOverview.verification.plansCompliant, corpusOverview.verification.plansChecked);
  assert.equal(corpusOverview.verification.tasksCompliant, corpusOverview.verification.tasksChecked);
  assert.equal(corpusOverview.domainMatrix.length, 8);
  assert.ok(corpusOverview.verification.averageEnterpriseScore >= 85);

  const docsAudit = auditDocsAndAdrs(root);
  assert.equal(docsAudit.valid, true, docsAudit.errors.join('\n'));
  assert.equal(docsAudit.complianceRate, 100);
  assert.ok(docsAudit.adrsChecked >= 9);
  assert.ok(docsAudit.docsChecked >= 7);

  const index = buildDocsIndex(root);
  assert.ok(index.totalDocs >= 22);
  assert.ok(index.entries.some((e) => e.path === 'AGENTS.md'));
  assert.ok(index.entries.some((e) => e.path === 'docs/divine-corpus-ontology.md'));
  assert.ok(index.entries.some((e) => e.path === 'docs/adr/ADR-0008-dedicated-orm-engine-package.md'));
  assert.ok(index.entries.some((e) => e.path === 'docs/adr/ADR-0009-machine-auditable-docs-and-adr-schemas.md'));

  const tokenHygiene = checkUiTokenHygiene(root);
  assert.equal(tokenHygiene.passed, true, tokenHygiene.violations.join('\n'));
  assert.ok(tokenHygiene.filesScanned >= 20);
});

test('checkUiTokenHygiene rejects raw hex Tailwind utility classes in isolated temp workspace', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'craft-token-'));
  try {
    fs.mkdirSync(path.join(tmpRoot, 'apps/ops/src/surfaces'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpRoot, 'apps/ops/src/surfaces/BadSurface.tsx'),
      `export const Bad = () => <div className="bg-[#0D1019] text-[#D4FF00]" />;\n`,
      'utf8',
    );
    const result = checkUiTokenHygiene(tmpRoot);
    assert.equal(result.passed, false);
    assert.ok(result.violations.some((v) => v.includes('bg-[#0D1019]')));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
