import type { CorpusEntryDto } from '@craft/contract';

/**
 * Primary Authoritative Corpus Dataset: Al-Qur'an (Al-Furqan & Al-Muhaymin).
 * Every enterprise agent decision, Plan, Task, and Architecture Decision Record
 * MUST anchor to at least one verified Al-Qur'an reference in this dataset.
 */
export const QURAN_CORPUS_ENTRIES: readonly CorpusEntryDto[] = [
  {
    id: 'QUR-002-282',
    scripture: 'quran',
    scriptureLabel: "Al-Qur'an (Primary Criterion)",
    role: 'primary_criterion',
    reference: 'QS Al-Baqarah 2:282',
    title: 'Kitabah — Immutable Contractual Writing & Witnessed Ledger',
    principleTerm: 'Al-Kitabah (الكتابة)',
    summaryId:
      'Kewajiban mencatat transaksi dan perjanjian secara tertulis, akurat, dan disaksikan agar mencegah sengketa serta menjamin akuntabilitas.',
    summaryEn:
      'Mandates written, exact, witnessed recording of obligations and contracts to eliminate ambiguity, prevent disputes, and establish an immutable ledger.',
    operationalMandate:
      'Every state mutation, financial ledger entry, Plan, and Task MUST be written in structured schema-validated records with UTC timestamps and tamper-evident audit trails.',
    domains: ['finance', 'governance', 'architecture'],
    ontologyIds: ['ONT-KITABAH', 'ONT-MIZAN'],
    harmonizesWithQuranIds: ['QUR-002-282'],
    authorityWeight: 1.0,
  },
  {
    id: 'QUR-004-058',
    scripture: 'quran',
    scriptureLabel: "Al-Qur'an (Primary Criterion)",
    role: 'primary_criterion',
    reference: 'QS An-Nisa 4:58',
    title: 'Amanah & Adl — Entrusted Stewardship & Fair Judgment',
    principleTerm: 'Al-Amanah & Al-Adl (الأمانة والعدل)',
    summaryId:
      'Perintah menunaikan amanah kepada yang berhak menerimanya dan menetapkan hukum atau keputusan di antara manusia dengan adil.',
    summaryEn:
      'Commands rendering trusts to their rightful owners and adjudicating between people with impartiality and justice.',
    operationalMandate:
      'Enforce strict role-based least-privilege access (RBAC), tenant isolation, zero credential leakage, and impartial automated gate enforcement.',
    domains: ['governance', 'operations', 'ethics'],
    ontologyIds: ['ONT-AMANAH', 'ONT-IHSAN'],
    harmonizesWithQuranIds: ['QUR-004-058'],
    authorityWeight: 1.0,
  },
  {
    id: 'QUR-042-038',
    scripture: 'quran',
    scriptureLabel: "Al-Qur'an (Primary Criterion)",
    role: 'primary_criterion',
    reference: 'QS Ash-Shura 42:38',
    title: 'Shura — Consultative Governance & Human-in-the-Loop',
    principleTerm: 'Ash-Shura (الشورى)',
    summaryId:
      'Urusan kolektif diputuskan melalui musyawarah yang transparan antar pemangku kepentingan yang bertanggung jawab.',
    summaryEn:
      'Establishes mutual consultation among accountable stakeholders before executing high-impact collective decisions.',
    operationalMandate:
      'High-stakes AI agent actions, financial disbursements, and production releases require explicit Human-in-the-Loop (Shura) approval gates and peer review.',
    domains: ['governance', 'intelligence', 'strategy'],
    ontologyIds: ['ONT-SHURA', 'ONT-AMANAH'],
    harmonizesWithQuranIds: ['QUR-042-038'],
    authorityWeight: 1.0,
  },
  {
    id: 'QUR-083-001',
    scripture: 'quran',
    scriptureLabel: "Al-Qur'an (Primary Criterion)",
    role: 'primary_criterion',
    reference: 'QS Al-Mutaffifin 83:1-3',
    title: 'Mizan — Exact Measurement & Zero Metric Manipulation',
    principleTerm: 'Al-Mizan (الميزان)',
    summaryId:
      'Kecaman keras terhadap kecurangan dalam takaran dan timbangan; menuntut keakuratan mutlak dalam pengukuran, harga, dan pelaporan.',
    summaryEn:
      'Strict prohibition of fraudulent scales and distorted measurements; mandates objective precision in billing, telemetry, and performance reporting.',
    operationalMandate:
      'KPI telemetry, billing ledgers, and scoring matrices MUST be calculated deterministically from verifiable data with zero inflated vanity metrics.',
    domains: ['finance', 'operations', 'ethics'],
    ontologyIds: ['ONT-MIZAN', 'ONT-KITABAH'],
    harmonizesWithQuranIds: ['QUR-083-001'],
    authorityWeight: 1.0,
  },
  {
    id: 'QUR-049-006',
    scripture: 'quran',
    scriptureLabel: "Al-Qur'an (Primary Criterion)",
    role: 'primary_criterion',
    reference: 'QS Al-Hujurat 49:6',
    title: 'Tabayyun — Verification & Evidence Before Action',
    principleTerm: 'At-Tabayyun (التبيّن)',
    summaryId:
      'Perintah meneliti dan memverifikasi kebenaran informasi sebelum bertindak agar tidak menimbulkan kerugian atau penyesalan.',
    summaryEn:
      'Commands thorough verification of incoming claims and data before taking action so no party is harmed by unverified assumptions.',
    operationalMandate:
      'Validate every API payload via Zod schemas, verify live research citations, run automated tests, and block unverified AI hallucinations from mutating state.',
    domains: ['intelligence', 'strategy', 'operations'],
    ontologyIds: ['ONT-TABAYYUN', 'ONT-ITQAN'],
    harmonizesWithQuranIds: ['QUR-049-006'],
    authorityWeight: 1.0,
  },
  {
    id: 'QUR-059-018',
    scripture: 'quran',
    scriptureLabel: "Al-Qur'an (Primary Criterion)",
    role: 'primary_criterion',
    reference: 'QS Al-Hashr 59:18',
    title: 'Muhasabah — Continuous Audit & Forward Strategic Planning',
    principleTerm: 'Al-Muhasabah (المحاسبة)',
    summaryId:
      'Perintah bagi setiap jiwa dan organisasi untuk mengaudit apa yang telah diperbuat demi mempersiapkan masa depan dengan kesadaran penuh.',
    summaryEn:
      'Calls for disciplined self-audit of past actions in order to prepare purposefully and responsibly for tomorrow.',
    operationalMandate:
      'Mandate recurring 8-stage evaluation, inventory, security audit, and Plan ↔ Task forward roadmapping prior to every major release cycle.',
    domains: ['strategy', 'governance', 'operations'],
    ontologyIds: ['ONT-MUHASABAH', 'ONT-KITABAH'],
    harmonizesWithQuranIds: ['QUR-059-018'],
    authorityWeight: 1.0,
  },
  {
    id: 'QUR-017-036',
    scripture: 'quran',
    scriptureLabel: "Al-Qur'an (Primary Criterion)",
    role: 'primary_criterion',
    reference: 'QS Al-Isra 17:36',
    title: 'Ilm & Accountability — No Unverified Execution',
    principleTerm: 'Al-Ilm wal-Masuliyyah (العلم والمسؤولية)',
    summaryId:
      'Larangan mengikuti sesuatu tanpa ilmu yang valid karena pendengaran, penglihatan, dan hati akan dimintai pertanggungjawaban.',
    summaryEn:
      'Forbids acting upon conjecture without verified knowledge, establishing complete traceability and accountability for every sensory and cognitive decision.',
    operationalMandate:
      'Autonomous agents MUST cite verified corpus IDs, ADR documents, or live tool output before proposing architectural or operational mutations.',
    domains: ['intelligence', 'architecture', 'ethics'],
    ontologyIds: ['ONT-TABAYYUN', 'ONT-AMANAH'],
    harmonizesWithQuranIds: ['QUR-017-036'],
    authorityWeight: 1.0,
  },
  {
    id: 'QUR-005-048',
    scripture: 'quran',
    scriptureLabel: "Al-Qur'an (Primary Criterion)",
    role: 'primary_criterion',
    reference: "QS Al-Ma'idah 5:48",
    title: 'Al-Muhaymin & Fastabiqul Khairat — Criterion Over Prior Scriptures',
    principleTerm: 'Al-Muhaymin (المهيمن)',
    summaryId:
      'Al-Qur’an diturunkan dengan kebenaran, membenarkan kitab-kitab sebelumnya sekaligus menjadi tolok ukur (muhaymin) serta mendorong berlomba dalam kebaikan.',
    summaryEn:
      'Establishes Al-Qur’an as the confirming and authoritative guardian/criterion over previous scriptures while summoning humanity to compete in excellence.',
    operationalMandate:
      'Treat Al-Qur’an entries as the authoritative primary criterion (weight 1.0) while harmonizing ethical parallels from Taurat, Zabur, and Injil as complementary corpus.',
    domains: ['ethics', 'strategy', 'governance'],
    ontologyIds: ['ONT-IHSAN', 'ONT-MIZAN'],
    harmonizesWithQuranIds: ['QUR-005-048'],
    authorityWeight: 1.0,
  },
  {
    id: 'QUR-002-275',
    scripture: 'quran',
    scriptureLabel: "Al-Qur'an (Primary Criterion)",
    role: 'primary_criterion',
    reference: 'QS Al-Baqarah 2:275',
    title: 'Halal Commerce & Anti-Exploitation Financial Ethics',
    principleTerm: "Al-Bay' vs Ar-Riba (البيع والربا)",
    summaryId:
      'Pembedaan tegas antara perdagangan yang sah dan produktif dengan praktik eksploitatif (riba) yang merusak keadilan ekonomi.',
    summaryEn:
      'Distinguishes legitimate value-creating trade from exploitative interest extraction, grounding financial workflows in real economic value.',
    operationalMandate:
      'Financial OS ledgers, invoicing, and treasury guardians MUST enforce transparent fee disclosure, real-asset backing, and ethical counterparty screening.',
    domains: ['finance', 'ethics', 'relationships'],
    ontologyIds: ['ONT-MIZAN', 'ONT-IHSAN'],
    harmonizesWithQuranIds: ['QUR-002-275'],
    authorityWeight: 1.0,
  },
  {
    id: 'QUR-028-026',
    scripture: 'quran',
    scriptureLabel: "Al-Qur'an (Primary Criterion)",
    role: 'primary_criterion',
    reference: 'QS Al-Qasas 28:26',
    title: 'Al-Qawiyy Al-Amin — Dual Criterion of Competence & Integrity',
    principleTerm: 'Al-Qawiyy Al-Amin (القوي الأمين)',
    summaryId:
      'Standar terbaik dalam memilih pelaksana tugas atau agen adalah kombinasi kekuatan kompetensi teknis (al-qawiyy) dan integritas amanah (al-amin).',
    summaryEn:
      'Defines the dual hiring and delegation standard: demonstrable capability paired with unwavering trustworthiness.',
    operationalMandate:
      'Evaluate every AI agent provider, addon module, and engineering contributor on both technical rigor (Itqan/tests) and security trustworthiness (Amanah/gates).',
    domains: ['intelligence', 'architecture', 'relationships'],
    ontologyIds: ['ONT-AMANAH', 'ONT-ITQAN'],
    harmonizesWithQuranIds: ['QUR-028-026'],
    authorityWeight: 1.0,
  },
  {
    id: 'QUR-016-090',
    scripture: 'quran',
    scriptureLabel: "Al-Qur'an (Primary Criterion)",
    role: 'primary_criterion',
    reference: 'QS An-Nahl 16:90',
    title: 'Adl & Ihsan — Justice, Benevolent Excellence & Harm Prevention',
    principleTerm: 'Al-Adl wal-Ihsan (العدل والإحسان)',
    summaryId:
      'Perintah menegakkan keadilan, berbuat ihsan (keunggulan yang memberi manfaat), dan mencegah kerusakan serta kezaliman.',
    summaryEn:
      'Enjoins justice, benevolent excellence beyond minimum compliance, and active prevention of harm, oppression, and systemic abuse.',
    operationalMandate:
      'Product UX, customer relationships, and platform policies MUST deliver accessible, non-dark-pattern value that protects end-users and partners.',
    domains: ['relationships', 'ethics', 'strategy'],
    ontologyIds: ['ONT-IHSAN', 'ONT-AMANAH'],
    harmonizesWithQuranIds: ['QUR-016-090'],
    authorityWeight: 1.0,
  },
  {
    id: 'QUR-067-003',
    scripture: 'quran',
    scriptureLabel: "Al-Qur'an (Primary Criterion)",
    role: 'primary_criterion',
    reference: 'QS Al-Mulk 67:3',
    title: 'Itqan — Structural Harmony & Zero-Defect Verification',
    principleTerm: 'Al-Itqan (الإتقان)',
    summaryId:
      'Kesempurnaan tatanan ciptaan tanpa celah atau ketimpangan, menjadi teladan rekayasa sistem yang teruji berulang kali hingga bebas cacat.',
    summaryEn:
      'Points to flawless structural coherence that withstands repeated inspection, inspiring zero-defect systems architecture and layered verification gates.',
    operationalMandate:
      'Enforce strict monorepo boundaries, TypeScript strict checking, deterministic unit tests, Local Gate, and CI Gate on every architectural change.',
    domains: ['architecture', 'operations'],
    ontologyIds: ['ONT-ITQAN', 'ONT-TABAYYUN'],
    harmonizesWithQuranIds: ['QUR-067-003'],
    authorityWeight: 1.0,
  },
];
