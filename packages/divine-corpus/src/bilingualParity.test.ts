import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_CORPUS_ENTRIES,
  DIVINE_ONTOLOGY_NODES,
  ENTERPRISE_DOMAINS,
  SCORING_DIMENSIONS,
} from './index';

test('all 24 scripture corpus entries provide non-empty EN and ID summaries', () => {
  assert.equal(ALL_CORPUS_ENTRIES.length, 24);
  for (const entry of ALL_CORPUS_ENTRIES) {
    assert.ok(
      entry.summaryEn.trim().length > 15,
      `${entry.id} missing English summaryEn`,
    );
    assert.ok(
      entry.summaryId.trim().length > 15,
      `${entry.id} missing Indonesian summaryId`,
    );
  }
});

test('all 8 ontology nodes, 8 domains, and 5 scoring dimensions have EN/ID parity', () => {
  assert.equal(DIVINE_ONTOLOGY_NODES.length, 8);
  for (const node of DIVINE_ONTOLOGY_NODES) {
    assert.ok(
      node.definitionEn.trim().length > 15,
      `${node.id} missing English definitionEn`,
    );
    assert.ok(
      node.definitionId.trim().length > 15,
      `${node.id} missing Indonesian definitionId`,
    );
  }

  assert.equal(ENTERPRISE_DOMAINS.length, 8);
  for (const dom of ENTERPRISE_DOMAINS) {
    assert.ok(dom.label.trim().length > 2, `${dom.id} missing EN label`);
    assert.ok(dom.labelId.trim().length > 2, `${dom.id} missing ID labelId`);
  }

  assert.equal(SCORING_DIMENSIONS.length, 5);
  for (const dim of SCORING_DIMENSIONS) {
    assert.ok(dim.label.trim().length > 2, `${dim.id} missing EN label`);
    assert.ok(dim.labelId.trim().length > 2, `${dim.id} missing ID labelId`);
  }
});
