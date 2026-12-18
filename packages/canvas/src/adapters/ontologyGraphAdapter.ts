import type { CorpusEntryDto, DomainId, OntologyNodeDto } from '@craft/contract';
import type {
  CanvasAccent,
  CanvasEdgeBlueprint,
  CanvasGraphBlueprint,
  CanvasNodeBlueprint,
} from '../types';

const SCRIPTURE_META: Array<{
  id: CorpusEntryDto['scripture'];
  label: string;
  role: string;
  accent: CanvasAccent;
}> = [
  { id: 'quran', label: "Al-Qur'an (Al-Muhaymin)", role: 'Primary Criterion · 1.0x', accent: 'primary' },
  { id: 'taurat', label: 'Taurat (Complementary)', role: 'Law & Covenant · 0.75x', accent: 'warning' },
  { id: 'zabur', label: 'Zabur (Complementary)', role: 'Wisdom & Leadership · 0.75x', accent: 'violet' },
  { id: 'injil', label: 'Injil (Complementary)', role: 'Stewardship & Mercy · 0.75x', accent: 'positive' },
];

const PILLAR_ACCENT: Record<OntologyNodeDto['pillar'], CanvasAccent> = {
  governance: 'warning',
  ledger: 'primary',
  verification: 'telemetry',
  excellence: 'positive',
};

const ALL_DOMAINS: Array<{ id: DomainId; label: string }> = [
  { id: 'governance', label: 'Governance' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'finance', label: 'Finance' },
  { id: 'intelligence', label: 'Intelligence' },
  { id: 'operations', label: 'Operations' },
  { id: 'relationships', label: 'Relationships' },
  { id: 'strategy', label: 'Strategy' },
  { id: 'ethics', label: 'Ethics' },
];

/**
 * Pure projection of the 4 Scriptures (24 entries) -> 8 Divine Ontology Nodes (ONT-*) -> 8 Enterprise Domains.
 */
export function buildOntologyGraph(
  corpusEntries: readonly CorpusEntryDto[],
  ontologyNodes: readonly OntologyNodeDto[],
): CanvasGraphBlueprint {
  const nodes: CanvasNodeBlueprint[] = [];
  const edges: CanvasEdgeBlueprint[] = [];
  const edgeIds = new Set<string>();

  const pushEdge = (edge: CanvasEdgeBlueprint) => {
    if (edgeIds.has(edge.id)) return;
    edgeIds.add(edge.id);
    edges.push(edge);
  };

  for (const scr of SCRIPTURE_META) {
    const entries = corpusEntries.filter((e) => e.scripture === scr.id);
    const scrNodeId = `scripture-${scr.id}`;
    nodes.push({
      id: scrNodeId,
      data: {
        nodeId: scrNodeId,
        lens: 'ontology',
        category: scr.role,
        title: scr.label,
        subtitle: `${entries.length} verified corpus entries`,
        metric: `${entries.length} anchors`,
        status: scr.id === 'quran' ? 'Primary' : 'Complementary',
        accent: scr.accent,
        width: 226,
        height: 88,
        scriptureId: scr.id,
        tags: entries.slice(0, 3).map((e) => e.id),
      },
    });
  }

  for (const ont of ontologyNodes) {
    const accent = PILLAR_ACCENT[ont.pillar] ?? 'telemetry';
    nodes.push({
      id: ont.id,
      data: {
        nodeId: ont.id,
        lens: 'ontology',
        category: `${ont.pillar.toUpperCase()} · ${ont.arabicTerm}`,
        title: ont.latinName,
        subtitle: ont.definitionEn,
        metric: `${ont.primaryQuranIds.length} Qur'an · ${ont.complementaryCorpusIds.length} Kitab`,
        status: ont.pillar,
        accent,
        width: 256,
        height: 108,
        ontologyId: ont.id,
        controls: ont.enforceableControls,
        tags: [...ont.primaryQuranIds, ...ont.complementaryCorpusIds.slice(0, 2)],
      },
    });

    const linkedScriptures = new Set<CorpusEntryDto['scripture']>();
    for (const qid of ont.primaryQuranIds) {
      if (corpusEntries.some((c) => c.id === qid && c.scripture === 'quran')) {
        linkedScriptures.add('quran');
      }
    }
    for (const cid of ont.complementaryCorpusIds) {
      const found = corpusEntries.find((c) => c.id === cid);
      if (found) linkedScriptures.add(found.scripture);
    }

    for (const scrId of linkedScriptures) {
      pushEdge({
        id: `e-scr-${scrId}-${ont.id}`,
        source: `scripture-${scrId}`,
        target: ont.id,
        label: scrId === 'quran' ? 'anchors' : 'harmonizes',
        animated: scrId === 'quran',
        data: { accent: scrId === 'quran' ? 'primary' : accent },
      });
    }

    for (const rel of ont.relations) {
      pushEdge({
        id: `e-rel-${ont.id}-${rel.targetId}`,
        source: ont.id,
        target: rel.targetId,
        label: rel.type,
        data: { relationType: rel.type, accent, dashed: true },
      });
    }

    for (const dom of ont.mappedDomains) {
      pushEdge({
        id: `e-dom-${ont.id}-${dom}`,
        source: ont.id,
        target: `domain-${dom}`,
        label: 'governs',
        data: { accent },
      });
    }
  }

  for (const dom of ALL_DOMAINS) {
    const domNodeId = `domain-${dom.id}`;
    const ontCount = ontologyNodes.filter((o) => o.mappedDomains.includes(dom.id)).length;
    nodes.push({
      id: domNodeId,
      data: {
        nodeId: domNodeId,
        lens: 'ontology',
        category: 'Enterprise Domain',
        title: dom.label,
        subtitle: `8x5 Matrix Domain · ${ontCount} ontology anchors`,
        metric: `${ontCount} ONT nodes`,
        status: 'Enforced',
        accent: 'telemetry',
        width: 212,
        height: 86,
        domainId: dom.id,
      },
    });
  }

  return {
    lens: 'ontology',
    direction: 'RIGHT',
    algorithm: 'layered',
    nodes,
    edges,
  };
}
