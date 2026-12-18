import type { OntologyNodeDto } from '@craft/contract';

/**
 * Canonical Divine <-> Enterprise Ontology Graph (8 Core Nodes).
 * Bridges scriptural ethics (Al-Qur'an primary + Taurat, Zabur, Injil complementary)
 * directly to enforceable CRAFT Company OS engineering and governance controls.
 */
export const DIVINE_ONTOLOGY_NODES: readonly OntologyNodeDto[] = [
  {
    id: 'ONT-AMANAH',
    arabicTerm: 'الأمانة',
    latinName: 'Amanah (Trusteeship & Security)',
    pillar: 'governance',
    definitionId:
      'Tanggung jawab menjaga kepercayaan atas data, otoritas, sumber daya, dan hak pengguna dengan disiplin akses minimum.',
    definitionEn:
      'Sacred trusteeship over data, authority, capital, and user rights enforced via least-privilege access and zero-trust security.',
    primaryQuranIds: ['QUR-004-058', 'QUR-017-036', 'QUR-028-026'],
    complementaryCorpusIds: [
      'TAU-EXO-18-21',
      'TAU-DEU-16-19',
      'ZAB-PSA-015-02',
      'INJ-LUK-16-10',
      'INJ-MAT-25-21',
    ],
    mappedDomains: ['governance', 'operations', 'architecture', 'ethics'],
    enforceableControls: [
      'Role-Based Access Control (RBAC) & tenant boundary isolation',
      'Static secret hygiene scan (0 hardcoded keys/tokens)',
      'Confined path resolution & strict input validation',
    ],
    relations: [
      {
        targetId: 'ONT-SHURA',
        type: 'REQUIRES',
        description: 'High-impact entrusted powers require consultative oversight.',
      },
      {
        targetId: 'ONT-KITABAH',
        type: 'GOVERNS',
        description: 'Trusteeship demands immutable written records of stewardship.',
      },
    ],
  },
  {
    id: 'ONT-KITABAH',
    arabicTerm: 'الكتابة',
    latinName: 'Kitabah (Immutable Ledger & Schema)',
    pillar: 'ledger',
    definitionId:
      'Pencatatan tertulis yang terstruktur, bertanggal UTC, tervalidasi skema, dan dapat diaudit lintas waktu.',
    definitionEn:
      'Structured, UTC-timestamped, schema-validated documentation of every contract, ledger mutation, plan, and task.',
    primaryQuranIds: ['QUR-002-282', 'QUR-059-018'],
    complementaryCorpusIds: ['TAU-LEV-19-35', 'ZAB-PSA-090-12'],
    mappedDomains: ['finance', 'governance', 'architecture'],
    enforceableControls: [
      'Bidirectional Plan <-> Task JSON schema with monotonic ISO-8601 UTC timestamps',
      'SHA-256 Docs Index drift detection (`npm run docs:index:check`)',
      'Append-only ledger & audit log for financial/workflow actions',
    ],
    relations: [
      {
        targetId: 'ONT-MIZAN',
        type: 'REINFORCES',
        description: 'Immutable records enable exact objective measurement.',
      },
      {
        targetId: 'ONT-MUHASABAH',
        type: 'REINFORCES',
        description: 'Historical ledger enables rigorous periodic self-audit.',
      },
    ],
  },
  {
    id: 'ONT-SHURA',
    arabicTerm: 'الشورى',
    latinName: 'Shura (Consultative HITL Governance)',
    pillar: 'governance',
    definitionId:
      'Pengambilan keputusan kolektif berbasis musyawarah, peer review, dan kendali manusia atas aksi agen otonom.',
    definitionEn:
      'Consultative multi-stakeholder governance ensuring Human-in-the-Loop approvals for consequential AI and financial actions.',
    primaryQuranIds: ['QUR-042-038'],
    complementaryCorpusIds: ['TAU-EXO-18-21', 'TAU-DEU-19-15', 'INJ-MAT-07-12'],
    mappedDomains: ['governance', 'intelligence', 'strategy'],
    enforceableControls: [
      'Human approval checkpoint (`CONDITIONAL_SHURA`) for borderline or high-risk actions',
      'PR review & CODEOWNERS enforcement before merging to main',
      'Explicit escalation workflow for autonomous agents',
    ],
    relations: [
      {
        targetId: 'ONT-TABAYYUN',
        type: 'REQUIRES',
        description: 'Consultation must rely on verified evidence, not rumor.',
      },
      {
        targetId: 'ONT-AMANAH',
        type: 'REINFORCES',
        description: 'Shared accountability prevents unilateral abuse of authority.',
      },
    ],
  },
  {
    id: 'ONT-MIZAN',
    arabicTerm: 'الميزان',
    latinName: 'Mizan (Exact Measurement & Fairness)',
    pillar: 'ledger',
    definitionId:
      'Keseimbangan dan ketepatan mutlak dalam takaran, metrik, bobot skor, dan keadilan transaksi ekonomi.',
    definitionEn:
      'Objective calibration and balance across financial ledgers, scoring matrices, KPIs, and commercial fairness.',
    primaryQuranIds: ['QUR-083-001', 'QUR-002-275', 'QUR-005-048'],
    complementaryCorpusIds: ['TAU-LEV-19-35', 'TAU-DEU-16-19', 'ZAB-PSA-015-02', 'INJ-MAT-25-21'],
    mappedDomains: ['finance', 'ethics', 'operations'],
    enforceableControls: [
      'Deterministic 8-Domain x 5-Dimension Scoring Matrix (no arbitrary scores)',
      'Zero vanity metrics; telemetry derived directly from MikroORM state',
      'Transparent, anti-exploitative financial billing rules',
    ],
    relations: [
      {
        targetId: 'ONT-ITQAN',
        type: 'MEASURES',
        description: 'Calibrated metrics quantify engineering and operational quality.',
      },
    ],
  },
  {
    id: 'ONT-TABAYYUN',
    arabicTerm: 'التبيّن',
    latinName: 'Tabayyun (Verification & Epistemic Rigor)',
    pillar: 'verification',
    definitionId:
      'Verifikasi berlapis atas fakta, sumber riset, input data, dan klaim agen sebelum dieksekusi ke sistem produksi.',
    definitionEn:
      'Layered verification of facts, live sources, user payloads, and AI outputs before mutating any system state.',
    primaryQuranIds: ['QUR-049-006', 'QUR-017-036'],
    complementaryCorpusIds: ['TAU-DEU-19-15', 'ZAB-PSA-119-105'],
    mappedDomains: ['intelligence', 'strategy', 'operations'],
    enforceableControls: [
      'Zod runtime validation on all API endpoints and JSON governance artifacts',
      'Automated corpus ID existence & primary Al-Qur’an anchor check in CI Gate',
      'Multi-source research verification (6 mandatory pillars)',
    ],
    relations: [
      {
        targetId: 'ONT-ITQAN',
        type: 'VALIDATES',
        description: 'Continuous verification catches defects prior to release.',
      },
    ],
  },
  {
    id: 'ONT-MUHASABAH',
    arabicTerm: 'المحاسبة',
    latinName: 'Muhasabah (Continuous Audit & Foresight)',
    pillar: 'verification',
    definitionId:
      'Evaluasi diri menyeluruh, inventarisasi aset, audit keamanan, dan perencanaan strategis berjangka ke depan.',
    definitionEn:
      'Systematic retrospective evaluation, inventory accounting, security auditing, and disciplined forward roadmapping.',
    primaryQuranIds: ['QUR-059-018'],
    complementaryCorpusIds: ['ZAB-PSA-090-12', 'ZAB-PSA-119-105', 'INJ-LUK-14-28'],
    mappedDomains: ['strategy', 'operations', 'governance'],
    enforceableControls: [
      'Rule 05: 8-Stage Strategic Intelligence & Planning Cycle before major releases',
      'Dependency vulnerability audits (`bun audit`) in CI Gate',
      'Living Competitive & Opportunity Radar document',
    ],
    relations: [
      {
        targetId: 'ONT-KITABAH',
        type: 'REQUIRES',
        description: 'Audits must produce dated, indexed plans and remediation tasks.',
      },
    ],
  },
  {
    id: 'ONT-IHSAN',
    arabicTerm: 'الإحسان',
    latinName: 'Ihsan (Benevolent Excellence & Value)',
    pillar: 'excellence',
    definitionId:
      'Berbuat melampaui batas minimal kepatuhan demi menghadirkan manfaat tulus, desain bermartabat, dan dampak positif.',
    definitionEn:
      'Pursuing benevolent excellence beyond minimum compliance to deliver dignified UX, fair economics, and positive human impact.',
    primaryQuranIds: ['QUR-016-090', 'QUR-005-048', 'QUR-002-275'],
    complementaryCorpusIds: ['ZAB-PSA-072-02', 'INJ-MAT-07-12', 'INJ-MAT-25-21'],
    mappedDomains: ['relationships', 'ethics', 'strategy'],
    enforceableControls: [
      'Accessible, dark-pattern-free UI with clear human controls',
      'Sovereign data portability & ethical market opportunity rubric',
      'Harm-prevention review on all external integrations',
    ],
    relations: [
      {
        targetId: 'ONT-ITQAN',
        type: 'REINFORCES',
        description: 'Benevolent intent manifests through craftsmanship and reliability.',
      },
    ],
  },
  {
    id: 'ONT-ITQAN',
    arabicTerm: 'الإتقان',
    latinName: 'Itqan (Architectural Craft & Zero-Defect)',
    pillar: 'excellence',
    definitionId:
      'Ketekunan rekayasa tingkat tinggi dengan batas arsitektur bersih, pengujian otomatis, dan keandalan produksi tanpa celah.',
    definitionEn:
      'Disciplined engineering craftsmanship enforcing clean monorepo boundaries, automated tests, and zero-defect delivery gates.',
    primaryQuranIds: ['QUR-067-003', 'QUR-028-026'],
    complementaryCorpusIds: ['INJ-LUK-16-10', 'INJ-LUK-14-28'],
    mappedDomains: ['architecture', 'operations', 'intelligence'],
    enforceableControls: [
      'Monorepo Import Boundary Rules (`BR-001`..`BR-006`) enforced in Local & CI Gates',
      'Zero TypeScript errors (`tsc --noEmit`) & passing deterministic `node:test` suite',
      'Real-browser UI verification before release sign-off',
    ],
    relations: [
      {
        targetId: 'ONT-TABAYYUN',
        type: 'REQUIRES',
        description: 'Zero-defect craft requires automated empirical testing.',
      },
    ],
  },
];
