import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_CORPUS_ENTRIES,
  DIVINE_ONTOLOGY_NODES,
  ENTERPRISE_DOMAINS,
  SCORING_DIMENSIONS,
  computeWeightedScore,
  evaluateWorkItem,
  getScriptureCounts,
  gradeFromScore,
  resolveOntologyForDomain,
  searchCorpus,
  verifyCorpusAndPlanTaskCompliance,
} from './index';

test('4-scripture dataset contains Al-Qur’an primary criterion and 3 complementary scriptures', () => {
  const counts = getScriptureCounts();
  assert.equal(counts.quran, 12);
  assert.equal(counts.taurat, 4);
  assert.equal(counts.zabur, 4);
  assert.equal(counts.injil, 4);
  assert.equal(ALL_CORPUS_ENTRIES.length, 24);

  const primary = ALL_CORPUS_ENTRIES.filter((e) => e.role === 'primary_criterion');
  assert.equal(primary.length, 12);
  assert.ok(primary.every((e) => e.scripture === 'quran' && e.authorityWeight === 1.0));
});

test('ontology graph and dataset cross-references have zero broken links', () => {
  assert.equal(DIVINE_ONTOLOGY_NODES.length, 8);
  assert.equal(ENTERPRISE_DOMAINS.length, 8);
  assert.equal(SCORING_DIMENSIONS.length, 5);

  const totalDimWeight = SCORING_DIMENSIONS.reduce((sum, d) => sum + d.weight, 0);
  assert.ok(Math.abs(totalDimWeight - 1.0) < 1e-9);

  const totalDomainWeight = ENTERPRISE_DOMAINS.reduce((sum, d) => sum + d.weight, 0);
  assert.ok(Math.abs(totalDomainWeight - 1.0) < 1e-9);

  const integrity = verifyCorpusAndPlanTaskCompliance([], []);
  assert.equal(integrity.valid, true, integrity.errors.join('\n'));
  assert.equal(integrity.errors.length, 0);
});

test('searchCorpus filters deterministically by scripture, domain, ontology, and query', () => {
  const mizanResults = searchCorpus({ query: 'mizan' });
  assert.ok(mizanResults.some((e) => e.id === 'QUR-083-001'));

  const tauratFinance = searchCorpus({ scripture: 'taurat', domain: 'finance' });
  assert.equal(tauratFinance.length, 1);
  assert.equal(tauratFinance[0].id, 'TAU-LEV-19-35');

  const injilMatches = searchCorpus({ scripture: 'injil', ontologyId: 'ONT-ITQAN' });
  assert.equal(injilMatches.length, 2);
});

test('resolveOntologyForDomain returns mapped nodes, scriptures, and controls', () => {
  const fin = resolveOntologyForDomain('finance');
  assert.equal(fin.domain.id, 'finance');
  assert.ok(fin.nodes.some((n) => n.id === 'ONT-MIZAN'));
  assert.ok(fin.primaryQuranEntries.some((e) => e.id === 'QUR-002-282'));
  assert.ok(fin.complementaryEntries.some((e) => e.id === 'TAU-LEV-19-35'));
  assert.ok(fin.controls.length >= 3);
});

test('scoring formula and grade boundaries are exact and penalize missing Al-Qur’an anchor', () => {
  const perfect = computeWeightedScore({
    corpusAlignment: 5,
    amanahSecurity: 5,
    kitabahAuditability: 5,
    mizanPrecision: 5,
    ihsanImpact: 5,
  });
  assert.equal(perfect, 100);
  assert.equal(gradeFromScore(92), 'S');
  assert.equal(gradeFromScore(84), 'A');
  assert.equal(gradeFromScore(75), 'B');
  assert.equal(gradeFromScore(65), 'C');
  assert.equal(gradeFromScore(64.9), 'D');

  // Approved with valid primary Al-Qur'an + complementary reference + ontology
  const approved = evaluateWorkItem({
    title: 'Implement Immutable Audit Trail',
    workType: 'task',
    domain: 'governance',
    corpusIds: ['QUR-002-282', 'TAU-DEU-19-15'],
    ontologyIds: ['ONT-KITABAH', 'ONT-AMANAH'],
    scores: {
      corpusAlignment: 4.8,
      amanahSecurity: 4.6,
      kitabahAuditability: 4.9,
      mizanPrecision: 4.5,
      ihsanImpact: 4.4,
    },
    notes: '',
  });
  assert.equal(approved.verdict, 'APPROVED');
  assert.equal(approved.corpusPenalty, 0);
  assert.equal(approved.hasPrimaryQuranAnchor, true);
  assert.equal(approved.hasComplementaryScripture, true);
  assert.equal(approved.grade, 'S');

  // Missing primary Al-Qur'an reference triggers penalty and blocks APPROVED verdict
  const missingQuran = evaluateWorkItem({
    title: 'Unanchored Feature',
    workType: 'proposal',
    domain: 'finance',
    corpusIds: ['TAU-LEV-19-35'],
    ontologyIds: ['ONT-MIZAN'],
    scores: {
      corpusAlignment: 4.5,
      amanahSecurity: 4.5,
      kitabahAuditability: 4.5,
      mizanPrecision: 4.5,
      ihsanImpact: 4.5,
    },
    notes: '',
  });
  assert.equal(missingQuran.hasPrimaryQuranAnchor, false);
  assert.equal(missingQuran.corpusPenalty, 15);
  assert.equal(missingQuran.weightedScore, 75);
  assert.equal(missingQuran.verdict, 'CONDITIONAL_SHURA');

  // Unknown corpus ID triggers REJECTED verdict
  const invalidId = evaluateWorkItem({
    title: 'Fabricated Citation Test',
    workType: 'agent_action',
    domain: 'intelligence',
    corpusIds: ['QUR-999-999'],
    ontologyIds: ['ONT-TABAYYUN'],
    scores: {
      corpusAlignment: 5,
      amanahSecurity: 5,
      kitabahAuditability: 5,
      mizanPrecision: 5,
      ihsanImpact: 5,
    },
    notes: '',
  });
  assert.equal(invalidId.verdict, 'REJECTED');
  assert.deepEqual(invalidId.unknownCorpusIds, ['QUR-999-999']);
});
