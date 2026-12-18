import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  AdrFrontmatterSchema,
  AgentDocSummary,
  DocFrontmatterSchema,
  DocsAuditItem,
  DocsAuditReport,
  DocsIndexDocument,
  DocsIndexDocumentSchema,
  DocsIndexEntry,
  EnterpriseGovernanceOverview,
  GateCheckResult,
  GateRunReport,
  GovernancePolicy,
  GovernancePolicySchema,
  PlanDocument,
  PlanDocumentSchema,
  PlanTaskIntegrityResult,
  TaskDocument,
  TaskDocumentSchema,
  validatePlanTaskIntegrity,
  WorkflowPipelineInfo,
} from '@craft/contract';
import {
  ALL_CORPUS_ENTRIES,
  buildDivineCorpusOverview,
  DIVINE_ONTOLOGY_NODES,
  verifyCorpusAndPlanTaskCompliance,
} from '@craft/divine-corpus';

export function resolveConfinedPath(rootDir: string, relativePath: string): string {
  const base = path.resolve(rootDir);
  const target = path.resolve(base, relativePath);
  if (target !== base && !target.startsWith(base + path.sep)) {
    throw new Error(`Path escapes workspace boundary: ${relativePath}`);
  }
  return target;
}

function walkFiles(dir: string, predicate: (rel: string) => boolean, baseDir = dir): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.name === 'node_modules' ||
      entry.name === 'dist' ||
      entry.name === '.git' ||
      entry.name === '.data' ||
      entry.name === '.playwright-cli'
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    const rel = path.relative(baseDir, full).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, predicate, baseDir));
    } else if (entry.isFile() && predicate(rel)) {
      results.push(rel);
    }
  }
  return results.sort();
}

function parseYamlScalar(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

export function parseYamlFrontmatter(content: string): {
  frontmatter: Record<string, unknown> | null;
  body: string;
  errors: string[];
} {
  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return {
      frontmatter: null,
      body: normalized,
      errors: ['Missing required YAML frontmatter block (`--- ... ---`) at top of document.'],
    };
  }

  const yamlBlock = match[1];
  const body = match[2];
  const data: Record<string, unknown> = {};
  const errors: string[] = [];
  let activeArrayKey: string | null = null;

  for (const rawLine of yamlBlock.split('\n')) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    if (trimmed.startsWith('- ')) {
      if (!activeArrayKey) {
        errors.push(`Unexpected YAML list item "${trimmed}" without parent key.`);
        continue;
      }
      const arr = Array.isArray(data[activeArrayKey]) ? (data[activeArrayKey] as unknown[]) : [];
      arr.push(parseYamlScalar(trimmed.slice(2)));
      data[activeArrayKey] = arr;
      continue;
    }

    const kvMatch = rawLine.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (!kvMatch) {
      errors.push(`Malformed YAML frontmatter line: "${rawLine}".`);
      continue;
    }

    const key = kvMatch[1];
    const rest = kvMatch[2].trim();

    if (rest === '') {
      data[key] = [];
      activeArrayKey = key;
      continue;
    }

    activeArrayKey = null;
    if (rest.startsWith('[') && rest.endsWith(']')) {
      const inner = rest.slice(1, -1).trim();
      data[key] = inner
        ? inner.split(',').map((part) => parseYamlScalar(part)).filter(Boolean)
        : [];
    } else {
      data[key] = parseYamlScalar(rest);
    }
  }

  return { frontmatter: data, body, errors };
}

function stripCodeFences(markdown: string): string {
  return markdown.replace(/```[\s\S]*?```/g, '');
}

function parseMarkdownDoc(content: string): {
  title: string;
  headings: string[];
  summary: string;
  wordCount: number;
} {
  const withoutFrontmatter = content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
  const lines = withoutFrontmatter.split(/\r?\n/);
  const headings: string[] = [];
  let title = '';
  let summary = '';
  let inFence = false;

  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const hMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      const headingText = hMatch[2].trim();
      if (!title && hMatch[1] === '#') {
        title = headingText;
      } else {
        headings.push(headingText);
      }
      continue;
    }
    if (
      !summary &&
      line.length > 15 &&
      !line.startsWith('|') &&
      !line.startsWith('-') &&
      !line.startsWith('*')
    ) {
      summary = line.replace(/\*\*/g, '').slice(0, 180);
    }
  }

  const words = withoutFrontmatter.trim().split(/\s+/).filter(Boolean).length;
  return {
    title: title || 'Untitled Document',
    headings: headings.slice(0, 10),
    summary: summary || title || 'Documentation artifact.',
    wordCount: words,
  };
}

function classifyDocCategory(relPath: string): DocsIndexEntry['category'] {
  if (relPath === 'AGENTS.md') return 'agent-const';
  if (relPath.startsWith('.agents/rules/')) return 'agent-rule';
  if (relPath.startsWith('.agents/skills/')) return 'agent-skill';
  if (relPath.startsWith('docs/adr/')) return 'adr';
  if (relPath === 'docs/architecture.md') return 'architecture';
  return 'guide';
}

export function buildDocsIndex(
  rootDir: string,
  nowIso: string = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
): DocsIndexDocument {
  const candidates: string[] = [];
  const rootAgents = resolveConfinedPath(rootDir, 'AGENTS.md');
  if (fs.existsSync(rootAgents)) {
    candidates.push('AGENTS.md');
  }

  for (const sub of ['.agents', 'docs']) {
    const absSub = resolveConfinedPath(rootDir, sub);
    const found = walkFiles(
      absSub,
      (rel) => rel.endsWith('.md') && rel !== 'docs/INDEX.md',
      path.resolve(rootDir),
    );
    candidates.push(...found);
  }

  const uniquePaths = Array.from(new Set(candidates)).sort();
  const categories: Record<string, number> = {};
  const entries: DocsIndexEntry[] = [];

  for (const relPath of uniquePaths) {
    const abs = resolveConfinedPath(rootDir, relPath);
    const content = fs.readFileSync(abs, 'utf8');
    const stat = fs.statSync(abs);
    const parsed = parseMarkdownDoc(content);
    const category = classifyDocCategory(relPath);
    categories[category] = (categories[category] ?? 0) + 1;

    const sha256 = crypto.createHash('sha256').update(content, 'utf8').digest('hex');
    const updatedAt = stat.mtime.toISOString().replace(/\.\d{3}Z$/, 'Z');
    const id = relPath
      .replace(/\.md$/i, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase();

    entries.push({
      id,
      path: relPath,
      title: parsed.title,
      category,
      summary: parsed.summary,
      headings: parsed.headings,
      wordCount: parsed.wordCount,
      sha256,
      updatedAt,
    });
  }

  return DocsIndexDocumentSchema.parse({
    $schema: '../schemas/docs-index.schema.json',
    schemaVersion: '1.0.0',
    generatedAt: nowIso,
    totalDocs: entries.length,
    categories,
    entries,
  });
}

export function renderDocsIndexMarkdown(index: DocsIndexDocument): string {
  const lines: string[] = [
    '# CRAFT Company OS — Enterprise Documentation Index',
    '',
    `> Auto-generated by \`npm run docs:index\` · Total indexed documents: **${index.totalDocs}** · Generated at \`${index.generatedAt}\``,
    '',
    '| Category | Document | Path | Words | SHA-256 (short) |',
    '| :--- | :--- | :--- | ---: | :--- |',
  ];

  for (const entry of index.entries) {
    lines.push(
      `| \`${entry.category}\` | ${entry.title} | \`${entry.path}\` | ${entry.wordCount} | \`${entry.sha256.slice(0, 12)}\` |`,
    );
  }

  lines.push('');
  return lines.join('\n');
}

export function writeDocsIndex(rootDir: string): DocsIndexDocument {
  const index = buildDocsIndex(rootDir);
  const jsonPath = resolveConfinedPath(rootDir, 'docs/index.json');
  const mdPath = resolveConfinedPath(rootDir, 'docs/INDEX.md');
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify(index, null, 2) + '\n', 'utf8');
  fs.writeFileSync(mdPath, renderDocsIndexMarkdown(index), 'utf8');
  return index;
}

export function checkDocsIndexFreshness(rootDir: string): {
  fresh: boolean;
  diffs: string[];
  indexedCount: number;
} {
  const jsonPath = resolveConfinedPath(rootDir, 'docs/index.json');
  if (!fs.existsSync(jsonPath)) {
    return { fresh: false, diffs: ['docs/index.json does not exist. Run `npm run docs:index`.'], indexedCount: 0 };
  }

  const existing = DocsIndexDocumentSchema.parse(
    JSON.parse(fs.readFileSync(jsonPath, 'utf8')),
  );
  const computed = buildDocsIndex(rootDir, existing.generatedAt);

  const diffs: string[] = [];
  const existingMap = new Map(existing.entries.map((e) => [e.path, e.sha256]));
  const computedMap = new Map(computed.entries.map((e) => [e.path, e.sha256]));

  for (const [docPath, hash] of computedMap.entries()) {
    const prev = existingMap.get(docPath);
    if (!prev) {
      diffs.push(`Unindexed document: ${docPath}`);
    } else if (prev !== hash) {
      diffs.push(`Stale hash for ${docPath} (re-run npm run docs:index)`);
    }
  }

  for (const docPath of existingMap.keys()) {
    if (!computedMap.has(docPath)) {
      diffs.push(`Deleted document still listed in docs/index.json: ${docPath}`);
    }
  }

  return { fresh: diffs.length === 0, diffs, indexedCount: existing.entries.length };
}

function validateRelativeMarkdownLinks(
  rootDir: string,
  relFilePath: string,
  markdownWithoutFences: string,
): string[] {
  const linkErrors: string[] = [];
  const baseRoot = path.resolve(rootDir);
  const fileDir = path.dirname(resolveConfinedPath(rootDir, relFilePath));
  // Strip inline code spans so patterns like `[x](y)` in examples aren't falsely treated as links
  const cleaned = markdownWithoutFences.replace(/`[^`\n]+`/g, '');
  const linkRegex = /!?\[[^\]]+\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let match: RegExpExecArray | null;
  while ((match = linkRegex.exec(cleaned)) !== null) {
    const rawTarget = match[1].trim();
    if (
      !rawTarget ||
      rawTarget.startsWith('http://') ||
      rawTarget.startsWith('https://') ||
      rawTarget.startsWith('mailto:') ||
      rawTarget.startsWith('#')
    ) {
      continue;
    }
    const targetNoHash = rawTarget.split('#')[0];
    if (!targetNoHash) continue;
    const resolved = path.resolve(fileDir, targetNoHash);
    if (resolved !== baseRoot && !resolved.startsWith(baseRoot + path.sep)) {
      linkErrors.push(`Relative link "${rawTarget}" escapes workspace boundary.`);
      continue;
    }
    if (!fs.existsSync(resolved)) {
      linkErrors.push(`Broken relative link "${rawTarget}" (target does not exist).`);
    }
  }
  return linkErrors;
}

export function auditDocsAndAdrs(rootDir: string): DocsAuditReport {
  const auditedAt = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const { plans } = loadAndValidatePlanTasks(rootDir);
  const validPlanIds = new Set(plans.map((p) => p.id));
  const validCorpusIds = new Set(ALL_CORPUS_ENTRIES.map((e) => e.id));
  const validOntologyIds = new Set(DIVINE_ONTOLOGY_NODES.map((n) => n.id));

  const adrDir = resolveConfinedPath(rootDir, 'docs/adr');
  const adrFiles = fs.existsSync(adrDir)
    ? fs
        .readdirSync(adrDir)
        .filter((f) => f.endsWith('.md'))
        .sort()
        .map((f) => `docs/adr/${f}`)
    : [];

  const docsDir = resolveConfinedPath(rootDir, 'docs');
  const docFiles = fs.existsSync(docsDir)
    ? fs
        .readdirSync(docsDir, { withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith('.md') && entry.name !== 'INDEX.md')
        .map((entry) => `docs/${entry.name}`)
        .sort()
    : [];

  // First pass: collect declared ADR IDs for cross-reference checks
  const validAdrIds = new Set<string>();
  const seenAdrIds = new Set<string>();
  const seenDocIds = new Set<string>();

  for (const relPath of adrFiles) {
    const content = fs.readFileSync(resolveConfinedPath(rootDir, relPath), 'utf8');
    const parsedFm = parseYamlFrontmatter(content);
    const candidateId = typeof parsedFm.frontmatter?.id === 'string' ? parsedFm.frontmatter.id : '';
    if (/^ADR-\d{4}$/.test(candidateId)) {
      validAdrIds.add(candidateId);
    }
  }

  const items: DocsAuditItem[] = [];
  const allErrors: string[] = [];

  for (const relPath of adrFiles) {
    const content = fs.readFileSync(resolveConfinedPath(rootDir, relPath), 'utf8');
    const fileName = path.basename(relPath);
    const fmResult = parseYamlFrontmatter(content);
    const bodyNoFences = stripCodeFences(fmResult.body);
    const parsedDoc = parseMarkdownDoc(content);
    const errors: string[] = [...fmResult.errors];

    const nameMatch = fileName.match(/^(?:ADR-)?(\d{4})-[a-z0-9-]+\.md$/);
    if (!nameMatch) {
      errors.push(
        `ADR filename "${fileName}" must match ^(?:ADR-)?\\d{4}-[a-z0-9-]+\\.md$.`,
      );
    }

    let id = 'UNKNOWN';
    let title = parsedDoc.title;
    let status = 'Invalid';
    let planRefs: string[] = [];
    let corpusAnchors: string[] = [];
    let ontologyNodes: string[] = [];
    let adrRefs: string[] = [];

    if (fmResult.frontmatter) {
      const checked = AdrFrontmatterSchema.strict().safeParse(fmResult.frontmatter);
      if (!checked.success) {
        for (const issue of checked.error.issues) {
          errors.push(`Frontmatter [${issue.path.join('.') || 'root'}]: ${issue.message}`);
        }
      } else {
        const fm = checked.data;
        id = fm.id;
        title = fm.title;
        status = fm.status;
        planRefs = fm.planRefs;
        corpusAnchors = fm.corpusAnchors;
        ontologyNodes = fm.ontologyNodes;
        adrRefs = [...(fm.supersedes ?? []), ...(fm.extends ?? [])];

        if (seenAdrIds.has(fm.id)) {
          errors.push(`Duplicate ADR id "${fm.id}".`);
        }
        seenAdrIds.add(fm.id);

        if (nameMatch && fm.id !== `ADR-${nameMatch[1]}`) {
          errors.push(`Frontmatter id "${fm.id}" does not match filename number ADR-${nameMatch[1]}.`);
        }

        for (const planId of fm.planRefs) {
          if (!validPlanIds.has(planId)) {
            errors.push(`Unknown planRef "${planId}" (not found in governance/plans/).`);
          }
        }
        for (const cid of fm.corpusAnchors) {
          if (!validCorpusIds.has(cid)) {
            errors.push(`Unknown corpusAnchor "${cid}" (not found in @craft/divine-corpus).`);
          }
        }
        for (const oid of fm.ontologyNodes) {
          if (!validOntologyIds.has(oid)) {
            errors.push(`Unknown ontologyNode "${oid}" (not found in DIVINE_ONTOLOGY_NODES).`);
          }
        }
        for (const refAdr of adrRefs) {
          if (!validAdrIds.has(refAdr)) {
            errors.push(`Unknown referenced ADR "${refAdr}" in supersedes/extends.`);
          }
        }
      }
    }

    const headingsLower = bodyNoFences
      .split(/\r?\n/)
      .map((l) => l.trim().match(/^#{2,3}\s+(.+)$/)?.[1]?.toLowerCase() ?? '')
      .filter(Boolean);
    const requiredSections = ['context', 'decision', 'consequences', 'references'];
    const missingSections = requiredSections.filter(
      (req) => !headingsLower.some((h) => new RegExp(`\\b${req}\\b`, 'i').test(h)),
    );
    const requiredSectionsOk = missingSections.length === 0;
    if (!requiredSectionsOk) {
      errors.push(`Missing required ADR sections: ${missingSections.join(', ')}.`);
    }

    if (parsedDoc.wordCount < 100) {
      errors.push(`Substantive content too short (${parsedDoc.wordCount} words; minimum 100).`);
    }

    const proseNoInlineCode = bodyNoFences.replace(/`[^`\n]+`/g, '');
    const placeholderMatches = proseNoInlineCode.match(/\b(?:TBD|TODO|FIXME|Lorem ipsum|placeholder)\b/gi);
    const placeholdersOk = !placeholderMatches || placeholderMatches.length === 0;
    if (!placeholdersOk) {
      errors.push(`Forbidden placeholder text detected: ${Array.from(new Set(placeholderMatches)).join(', ')}.`);
    }

    const linkErrors = validateRelativeMarkdownLinks(rootDir, relPath, bodyNoFences);
    const linksOk = linkErrors.length === 0;
    errors.push(...linkErrors);

    const valid = errors.length === 0;
    if (!valid) {
      allErrors.push(`${relPath}: ${errors.join(' ')}`);
    }

    items.push({
      path: relPath,
      kind: 'adr',
      id,
      title,
      status,
      valid,
      wordCount: parsedDoc.wordCount,
      planRefs,
      adrRefs,
      corpusAnchors,
      ontologyNodes,
      requiredSectionsOk,
      linksOk,
      placeholdersOk,
      errors,
    });
  }

  for (const relPath of docFiles) {
    const content = fs.readFileSync(resolveConfinedPath(rootDir, relPath), 'utf8');
    const fileName = path.basename(relPath);
    const fmResult = parseYamlFrontmatter(content);
    const bodyNoFences = stripCodeFences(fmResult.body);
    const parsedDoc = parseMarkdownDoc(content);
    const errors: string[] = [...fmResult.errors];

    if (!/^[a-z0-9-]+\.md$/.test(fileName)) {
      errors.push(`Documentation filename "${fileName}" must match ^[a-z0-9-]+\\.md$.`);
    }

    let id = 'UNKNOWN';
    let title = parsedDoc.title;
    let status = 'Invalid';
    let planRefs: string[] = [];
    let adrRefs: string[] = [];
    let corpusAnchors: string[] = [];
    let ontologyNodes: string[] = [];

    if (fmResult.frontmatter) {
      const checked = DocFrontmatterSchema.strict().safeParse(fmResult.frontmatter);
      if (!checked.success) {
        for (const issue of checked.error.issues) {
          errors.push(`Frontmatter [${issue.path.join('.') || 'root'}]: ${issue.message}`);
        }
      } else {
        const fm = checked.data;
        id = fm.id;
        title = fm.title;
        status = fm.status;
        planRefs = fm.planRefs;
        adrRefs = fm.adrRefs;
        corpusAnchors = fm.corpusAnchors;
        ontologyNodes = fm.ontologyNodes;

        if (seenDocIds.has(fm.id)) {
          errors.push(`Duplicate doc id "${fm.id}".`);
        }
        seenDocIds.add(fm.id);

        for (const planId of fm.planRefs) {
          if (!validPlanIds.has(planId)) {
            errors.push(`Unknown planRef "${planId}" (not found in governance/plans/).`);
          }
        }
        for (const adrId of fm.adrRefs) {
          if (!validAdrIds.has(adrId)) {
            errors.push(`Unknown adrRef "${adrId}" (not found in docs/adr/).`);
          }
        }
        for (const cid of fm.corpusAnchors) {
          if (!validCorpusIds.has(cid)) {
            errors.push(`Unknown corpusAnchor "${cid}" (not found in @craft/divine-corpus).`);
          }
        }
        for (const oid of fm.ontologyNodes) {
          if (!validOntologyIds.has(oid)) {
            errors.push(`Unknown ontologyNode "${oid}" (not found in DIVINE_ONTOLOGY_NODES).`);
          }
        }
      }
    }

    const h1Count = bodyNoFences
      .split(/\r?\n/)
      .filter((l) => /^#\s+.+$/.test(l.trim())).length;
    const h2Count = bodyNoFences
      .split(/\r?\n/)
      .filter((l) => /^##\s+.+$/.test(l.trim())).length;
    const requiredSectionsOk = h1Count >= 1 && h2Count >= 2;
    if (!requiredSectionsOk) {
      errors.push('Documentation must include an H1 title and at least 2 H2 sections.');
    }

    if (parsedDoc.wordCount < 100) {
      errors.push(`Substantive content too short (${parsedDoc.wordCount} words; minimum 100).`);
    }

    const proseNoInlineCode = bodyNoFences.replace(/`[^`\n]+`/g, '');
    const placeholderMatches = proseNoInlineCode.match(/\b(?:TBD|TODO|FIXME|Lorem ipsum|placeholder)\b/gi);
    const placeholdersOk = !placeholderMatches || placeholderMatches.length === 0;
    if (!placeholdersOk) {
      errors.push(`Forbidden placeholder text detected: ${Array.from(new Set(placeholderMatches)).join(', ')}.`);
    }

    const linkErrors = validateRelativeMarkdownLinks(rootDir, relPath, bodyNoFences);
    const linksOk = linkErrors.length === 0;
    errors.push(...linkErrors);

    const valid = errors.length === 0;
    if (!valid) {
      allErrors.push(`${relPath}: ${errors.join(' ')}`);
    }

    items.push({
      path: relPath,
      kind: 'doc',
      id,
      title,
      status,
      valid,
      wordCount: parsedDoc.wordCount,
      planRefs,
      adrRefs,
      corpusAnchors,
      ontologyNodes,
      requiredSectionsOk,
      linksOk,
      placeholdersOk,
      errors,
    });
  }

  const adrItems = items.filter((i) => i.kind === 'adr');
  const docItems = items.filter((i) => i.kind === 'doc');
  const adrsPassed = adrItems.filter((i) => i.valid).length;
  const docsPassed = docItems.filter((i) => i.valid).length;
  const totalAudited = items.length;
  const totalPassed = adrsPassed + docsPassed;
  const complianceRate = totalAudited > 0 ? Math.round((totalPassed / totalAudited) * 100) : 100;

  return {
    valid: allErrors.length === 0 && totalAudited > 0,
    auditedAt,
    totalAudited,
    adrsChecked: adrItems.length,
    adrsPassed,
    docsChecked: docItems.length,
    docsPassed,
    complianceRate,
    errors: allErrors,
    items,
  };
}

export function loadGovernancePolicy(rootDir: string): GovernancePolicy {
  const policyPath = resolveConfinedPath(rootDir, 'governance/policy.json');
  const raw = JSON.parse(fs.readFileSync(policyPath, 'utf8'));
  return GovernancePolicySchema.parse(raw);
}

export function extractImportSpecifiers(sourceCode: string): string[] {
  const specs: string[] = [];
  const regex = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(sourceCode)) !== null) {
    specs.push(match[1]);
  }
  return specs;
}

export function checkImportBoundaries(
  rootDir: string,
  policy: GovernancePolicy,
): { passed: boolean; violations: string[]; filesScanned: number } {
  const violations: string[] = [];
  let filesScanned = 0;

  for (const rule of policy.boundaryRules) {
    const targetDir = resolveConfinedPath(rootDir, rule.sourceGlob);
    const files = walkFiles(
      targetDir,
      (rel) => /\.(ts|tsx|mts|cts)$/.test(rel) && !rel.endsWith('.test.ts'),
      path.resolve(rootDir),
    );
    filesScanned += files.length;

    for (const rel of files) {
      const content = fs.readFileSync(resolveConfinedPath(rootDir, rel), 'utf8');
      const imports = extractImportSpecifiers(content);
      for (const spec of imports) {
        for (const forbidden of rule.forbiddenImports) {
          if (spec === forbidden || spec.startsWith(forbidden)) {
            violations.push(
              `[${rule.id}] ${rel} imports forbidden module "${spec}" (${rule.description})`,
            );
          }
        }
      }
    }
  }

  return { passed: violations.length === 0, violations, filesScanned };
}

export function checkRequiredArtifacts(
  rootDir: string,
  policy: GovernancePolicy,
): { passed: boolean; missing: string[]; addonCount: number } {
  const missing: string[] = [];
  const required = [
    ...policy.requiredRootFiles,
    ...policy.requiredAgentRules,
    ...policy.requiredWorkflows,
  ];
  for (const rel of required) {
    if (!fs.existsSync(resolveConfinedPath(rootDir, rel))) {
      missing.push(rel);
    }
  }

  // Verify every packages/addon-* directory has package.json and src/index.ts
  const packagesDir = resolveConfinedPath(rootDir, 'packages');
  let addonCount = 0;
  if (fs.existsSync(packagesDir)) {
    for (const entry of fs.readdirSync(packagesDir, { withFileTypes: true })) {
      if (entry.isDirectory() && entry.name.startsWith('addon-')) {
        addonCount += 1;
        const pkgJson = path.join('packages', entry.name, 'package.json');
        const indexTs = path.join('packages', entry.name, 'src', 'index.ts');
        if (!fs.existsSync(resolveConfinedPath(rootDir, pkgJson))) {
          missing.push(pkgJson);
        }
        if (!fs.existsSync(resolveConfinedPath(rootDir, indexTs))) {
          missing.push(indexTs);
        }
      }
    }
  }

  return { passed: missing.length === 0, missing, addonCount };
}

export function checkSecretHygiene(rootDir: string): {
  passed: boolean;
  findings: string[];
  filesScanned: number;
} {
  const findings: string[] = [];
  const patterns: { name: string; regex: RegExp }[] = [
    { name: 'Google API Key', regex: /AIza[0-9A-Za-z_-]{35}/ },
    { name: 'GitHub PAT', regex: /ghp_[0-9A-Za-z]{36}/ },
    { name: 'OpenAI/Stripe Secret', regex: /\bsk-(?:live|proj|test)-[0-9A-Za-z]{20,}/ },
    { name: 'Private Key Block', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  ];

  const scanDirs = ['apps', 'packages', 'tools', 'governance', '.github'];
  let filesScanned = 0;

  for (const dir of scanDirs) {
    const abs = resolveConfinedPath(rootDir, dir);
    const files = walkFiles(
      abs,
      (rel) => /\.(ts|tsx|js|mjs|json|yml|yaml)$/.test(rel) && !rel.endsWith('.test.ts'),
      path.resolve(rootDir),
    );
    filesScanned += files.length;

    for (const rel of files) {
      const content = fs.readFileSync(resolveConfinedPath(rootDir, rel), 'utf8');
      for (const pat of patterns) {
        if (pat.regex.test(content)) {
          findings.push(`Potential ${pat.name} detected in ${rel}`);
        }
      }
    }
  }

  return { passed: findings.length === 0, findings, filesScanned };
}

const UI_TOKEN_HYGIENE_TARGETS = [
  'packages/ui/src',
  'packages/canvas/src',
  'apps/ops/src/surfaces',
  'apps/ops/src/components/AuditTrailView.tsx',
  'apps/ops/src/components/GovernanceView.tsx',
  'apps/ops/src/components/CorpusView.tsx',
  'apps/ops/src/components/corpus',
  'apps/ops/src/components/OpsModals.tsx',
  'apps/ops/src/App.tsx',
] as const;

const RAW_HEX_UTILITY_RE =
  /(?:bg|text|border|outline|ring|fill|stroke|from|via|to|shadow)-\[[^\]]*#[0-9A-Fa-f]{3,8}[^\]]*\]/;

export function checkUiTokenHygiene(rootDir: string): {
  passed: boolean;
  violations: string[];
  filesScanned: number;
} {
  const violations: string[] = [];
  const candidateFiles = new Set<string>();

  for (const relTarget of UI_TOKEN_HYGIENE_TARGETS) {
    const absTarget = resolveConfinedPath(rootDir, relTarget);
    if (!fs.existsSync(absTarget)) continue;
    const stat = fs.statSync(absTarget);
    if (stat.isDirectory()) {
      const files = walkFiles(
        absTarget,
        (rel) => /\.(ts|tsx)$/.test(rel) && !/\.test\.tsx?$/.test(rel),
        path.resolve(rootDir),
      );
      files.forEach((f) => candidateFiles.add(f));
    } else if (stat.isFile() && /\.(ts|tsx)$/.test(relTarget)) {
      candidateFiles.add(relTarget);
    }
  }

  for (const rel of Array.from(candidateFiles).sort()) {
    const content = fs.readFileSync(resolveConfinedPath(rootDir, rel), 'utf8');
    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      const match = line.match(RAW_HEX_UTILITY_RE);
      if (match) {
        violations.push(
          `${rel}:${idx + 1} uses raw hex utility "${match[0]}" instead of semantic --craft-* token`,
        );
      }
    });
  }

  return {
    passed: violations.length === 0,
    violations,
    filesScanned: candidateFiles.size,
  };
}

export function loadAndValidatePlanTasks(rootDir: string): {
  plans: PlanDocument[];
  tasks: TaskDocument[];
  integrity: PlanTaskIntegrityResult;
  schemaErrors: string[];
} {
  const schemaErrors: string[] = [];
  const plans: PlanDocument[] = [];
  const tasks: TaskDocument[] = [];

  const plansDir = resolveConfinedPath(rootDir, 'governance/plans');
  if (fs.existsSync(plansDir)) {
    for (const file of fs.readdirSync(plansDir).filter((f) => f.endsWith('.json')).sort()) {
      const rel = `governance/plans/${file}`;
      try {
        const parsed = PlanDocumentSchema.parse(
          JSON.parse(fs.readFileSync(resolveConfinedPath(rootDir, rel), 'utf8')),
        );
        plans.push(parsed);
      } catch (err) {
        schemaErrors.push(`${rel}: ${err instanceof Error ? err.message : 'Invalid schema'}`);
      }
    }
  }

  const tasksDir = resolveConfinedPath(rootDir, 'governance/tasks');
  if (fs.existsSync(tasksDir)) {
    for (const file of fs.readdirSync(tasksDir).filter((f) => f.endsWith('.json')).sort()) {
      const rel = `governance/tasks/${file}`;
      try {
        const parsed = TaskDocumentSchema.parse(
          JSON.parse(fs.readFileSync(resolveConfinedPath(rootDir, rel), 'utf8')),
        );
        tasks.push(parsed);
      } catch (err) {
        schemaErrors.push(`${rel}: ${err instanceof Error ? err.message : 'Invalid schema'}`);
      }
    }
  }

  const integrity = validatePlanTaskIntegrity(plans, tasks);
  if (schemaErrors.length > 0) {
    integrity.valid = false;
    integrity.errors = [...schemaErrors, ...integrity.errors];
  }

  return { plans, tasks, integrity, schemaErrors };
}

export function runFastGovernanceGate(
  rootDir: string,
  scope: 'local' | 'ci' = 'local',
): GateRunReport {
  const gateStart = Date.now();
  const checks: GateCheckResult[] = [];
  const policy = loadGovernancePolicy(rootDir);

  // 1. Monorepo Boundary Rules
  {
    const t0 = Date.now();
    const res = checkImportBoundaries(rootDir, policy);
    checks.push({
      id: 'govern-boundaries',
      name: 'Monorepo Import Boundary Rules',
      category: 'governance',
      status: res.passed ? 'pass' : 'fail',
      blocking: true,
      durationMs: Date.now() - t0,
      detail: res.passed
        ? `0 violations across ${res.filesScanned} source files (${policy.boundaryRules.length} rules).`
        : res.violations.join(' | '),
    });
  }

  // 2. Required Enterprise Artifacts & Addon Manifests
  {
    const t0 = Date.now();
    const res = checkRequiredArtifacts(rootDir, policy);
    checks.push({
      id: 'govern-artifacts',
      name: 'Enterprise Artifacts & Addon Structure',
      category: 'governance',
      status: res.passed ? 'pass' : 'fail',
      blocking: true,
      durationMs: Date.now() - t0,
      detail: res.passed
        ? `All required rules, workflows, schemas, and ${res.addonCount} Odoo addons verified.`
        : `Missing required artifacts: ${res.missing.join(', ')}`,
    });
  }

  // 3. Plan <-> Task JSON Schema & UTC Timestamp Integrity
  {
    const t0 = Date.now();
    const res = loadAndValidatePlanTasks(rootDir);
    checks.push({
      id: 'schema-plan-task',
      name: 'Plan ↔ Task JSON Schema & Timestamps',
      category: 'schema',
      status: res.integrity.valid ? 'pass' : 'fail',
      blocking: true,
      durationMs: Date.now() - t0,
      detail: res.integrity.valid
        ? `${res.integrity.stats.planCount} plans ↔ ${res.integrity.stats.taskCount} tasks (${res.integrity.stats.linkedPairs} verified links, UTC monotonic).`
        : res.integrity.errors.join(' | '),
    });
  }

  // 4. Docs Index Freshness
  {
    const t0 = Date.now();
    const res = checkDocsIndexFreshness(rootDir);
    checks.push({
      id: 'docs-index-freshness',
      name: 'Docs Index SHA-256 Drift Check',
      category: 'docs',
      status: res.fresh ? 'pass' : 'fail',
      blocking: true,
      durationMs: Date.now() - t0,
      detail: res.fresh
        ? `docs/index.json is synchronized across ${res.indexedCount} indexed markdown documents.`
        : res.diffs.join(' | '),
    });
  }

  // 4b. Docs & ADR Machine Schema, Cross-Links & Structure Audit
  {
    const t0 = Date.now();
    const res = auditDocsAndAdrs(rootDir);
    checks.push({
      id: 'docs-schema-audit',
      name: 'Docs & ADR Schema, Cross-Link & Content Audit',
      category: 'docs',
      status: res.valid ? 'pass' : 'fail',
      blocking: true,
      durationMs: Date.now() - t0,
      detail: res.valid
        ? `${res.adrsPassed}/${res.adrsChecked} ADRs & ${res.docsPassed}/${res.docsChecked} Docs verified (${res.complianceRate}% schema, links, QUR/ONT & PLAN parity).`
        : res.errors.slice(0, 4).join(' | '),
    });
  }

  // 5. Secret Hygiene
  {
    const t0 = Date.now();
    const res = checkSecretHygiene(rootDir);
    checks.push({
      id: 'security-secrets',
      name: 'Static Secret Hygiene Scan',
      category: 'security',
      status: res.passed ? 'pass' : 'fail',
      blocking: true,
      durationMs: Date.now() - t0,
      detail: res.passed
        ? `0 hardcoded credential patterns across ${res.filesScanned} workspace files.`
        : res.findings.join(' | '),
    });
  }

  // 6. Divine Corpus (Al-Qur'an + 3 Kitab), Ontology & Domain Scoring Matrix Gate
  {
    const t0 = Date.now();
    const { plans, tasks } = loadAndValidatePlanTasks(rootDir);
    const res = verifyCorpusAndPlanTaskCompliance(plans, tasks);
    checks.push({
      id: 'divine-corpus-scoring',
      name: 'Divine Corpus (4-Kitab) & Domain Scoring Matrix',
      category: 'governance',
      status: res.valid ? 'pass' : 'fail',
      blocking: true,
      durationMs: Date.now() - t0,
      detail: res.valid
        ? `${res.totalEntries} corpus entries (Q:${res.countsByScripture.quran}/T:${res.countsByScripture.taurat}/Z:${res.countsByScripture.zabur}/I:${res.countsByScripture.injil}), ${res.ontologyNodeCount} ontology nodes · ${res.plansCompliant}/${res.plansChecked} plans & ${res.tasksCompliant}/${res.tasksChecked} tasks verified (Avg ${res.averageEnterpriseScore}/100, Grade ${res.enterpriseGrade}).`
        : res.errors.slice(0, 4).join(' | '),
    });
  }

  // 7. Semantic Design Token Hygiene (Zero raw-hex Tailwind utility drift)
  {
    const t0 = Date.now();
    const res = checkUiTokenHygiene(rootDir);
    checks.push({
      id: 'ui-token-hygiene',
      name: 'Semantic UI Token Hygiene Scan',
      category: 'governance',
      status: res.passed ? 'pass' : 'fail',
      blocking: true,
      durationMs: Date.now() - t0,
      detail: res.passed
        ? `0 raw-hex Tailwind utilities across ${res.filesScanned} UI files (@craft/design-tokens).`
        : res.violations.slice(0, 4).join(' | '),
    });
  }

  const passed = checks.every((c) => !c.blocking || c.status === 'pass');
  return {
    schemaVersion: '1.0.0',
    scope,
    ranAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    passed,
    totalDurationMs: Date.now() - gateStart,
    checks,
  };
}

export function buildWorkspaceCorpusOverview(rootDir: string) {
  const { plans, tasks } = loadAndValidatePlanTasks(rootDir);
  return buildDivineCorpusOverview(plans, tasks);
}

function loadAgentDocs(rootDir: string): AgentDocSummary[] {
  const docs: AgentDocSummary[] = [];
  const targets: { rel: string; kind: AgentDocSummary['kind'] }[] = [];

  if (fs.existsSync(resolveConfinedPath(rootDir, 'AGENTS.md'))) {
    targets.push({ rel: 'AGENTS.md', kind: 'constitution' });
  }

  const ruleFiles = walkFiles(
    resolveConfinedPath(rootDir, '.agents/rules'),
    (rel) => rel.endsWith('.md'),
    path.resolve(rootDir),
  );
  ruleFiles.forEach((rel) => targets.push({ rel, kind: 'rule' }));

  const skillFiles = walkFiles(
    resolveConfinedPath(rootDir, '.agents/skills'),
    (rel) => rel.endsWith('.md'),
    path.resolve(rootDir),
  );
  skillFiles.forEach((rel) => targets.push({ rel, kind: 'skill' }));

  for (const item of targets) {
    const content = fs.readFileSync(resolveConfinedPath(rootDir, item.rel), 'utf8');
    const parsed = parseMarkdownDoc(content);
    docs.push({
      id: item.rel.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase(),
      path: item.rel,
      kind: item.kind,
      title: parsed.title,
      summary: parsed.summary,
      content,
    });
  }

  return docs;
}

function loadWorkflowPipelines(rootDir: string): WorkflowPipelineInfo[] {
  const wfDir = resolveConfinedPath(rootDir, '.github/workflows');
  if (!fs.existsSync(wfDir)) return [];

  const files = fs
    .readdirSync(wfDir)
    .filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'))
    .sort();

  return files.map((file) => {
    const rel = `.github/workflows/${file}`;
    const raw = fs.readFileSync(resolveConfinedPath(rootDir, rel), 'utf8');
    const nameMatch = raw.match(/^name:\s*(.+)$/m);
    const triggers: string[] = [];
    if (/pull_request:/.test(raw)) triggers.push('pull_request');
    if (/push:/.test(raw)) triggers.push('push');
    if (/schedule:/.test(raw)) triggers.push('schedule');
    if (/workflow_dispatch:/.test(raw)) triggers.push('workflow_dispatch');

    const jobsSection = raw.split(/\njobs:\s*\n/)[1] ?? '';
    const jobs = Array.from(jobsSection.matchAll(/^  ([a-zA-Z0-9_-]+):\s*$/gm)).map(
      (m) => m[1],
    );

    return {
      id: file.replace(/\.ya?ml$/, ''),
      file: rel,
      name: nameMatch ? nameMatch[1].trim().replace(/^['"]|['"]$/g, '') : file,
      triggers,
      jobs,
    };
  });
}

export function buildEnterpriseOverview(rootDir: string): EnterpriseGovernanceOverview {
  const policy = loadGovernancePolicy(rootDir);
  const { plans, tasks, integrity } = loadAndValidatePlanTasks(rootDir);

  let docsIndex: DocsIndexDocument | null = null;
  const indexPath = resolveConfinedPath(rootDir, 'docs/index.json');
  if (fs.existsSync(indexPath)) {
    try {
      docsIndex = DocsIndexDocumentSchema.parse(
        JSON.parse(fs.readFileSync(indexPath, 'utf8')),
      );
    } catch {
      docsIndex = null;
    }
  }

  const docsAudit = auditDocsAndAdrs(rootDir);
  const lastGateReport = runFastGovernanceGate(rootDir, 'local');

  return {
    generatedAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    policy,
    plans,
    tasks,
    integrity,
    docsIndex,
    docsAudit,
    agentDocs: loadAgentDocs(rootDir),
    workflows: loadWorkflowPipelines(rootDir),
    lastGateReport,
  };
}
