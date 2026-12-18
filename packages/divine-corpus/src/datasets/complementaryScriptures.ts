import type { CorpusEntryDto } from '@craft/contract';

/**
 * Complementary Scriptural Corpus Dataset:
 * 3 Kitab Pelengkap — Taurat, Zabur, dan Injil.
 * Harmonized comparatively under Al-Qur'an as Al-Muhaymin (Q.S. 5:48) to enrich
 * cross-civilizational enterprise ethics, stewardship, covenant law, and governance.
 */
export const COMPLEMENTARY_CORPUS_ENTRIES: readonly CorpusEntryDto[] = [
  // ======================== TAURAT (4 ENTRIES) ========================
  {
    id: 'TAU-EXO-18-21',
    scripture: 'taurat',
    scriptureLabel: 'Taurat (Complementary Corpus)',
    role: 'complementary',
    reference: 'Taurat — Keluaran / Exodus 18:21',
    title: 'Delegasi Terstruktur & Seleksi Pemimpin Anti-Suap',
    principleTerm: 'Capable & Trustworthy Delegation',
    summaryId:
      'Pemilihan pelaksana yang cakap, berintegritas, jujur, dan membenci suap untuk membagi tanggung jawab secara berjenjang.',
    summaryEn:
      'Mandates selecting capable, truth-aligned, bribe-resistant stewards across tiered operational scopes rather than centralizing bottlenecks.',
    operationalMandate:
      'Decompose monolithic operations into modular Odoo-style addons with clear ownership, CODEOWNERS, and separation of duties.',
    domains: ['governance', 'architecture', 'relationships'],
    ontologyIds: ['ONT-AMANAH', 'ONT-SHURA'],
    harmonizesWithQuranIds: ['QUR-028-026', 'QUR-004-058'],
    authorityWeight: 0.75,
  },
  {
    id: 'TAU-LEV-19-35',
    scripture: 'taurat',
    scriptureLabel: 'Taurat (Complementary Corpus)',
    role: 'complementary',
    reference: 'Taurat — Imamat / Leviticus 19:35-36',
    title: 'Standar Timbangan, Ukuran & Integritas Transaksi',
    principleTerm: 'Honest Scales & Balances',
    summaryId:
      'Larangan berlaku curang dalam ukuran panjang, berat, dan takaran; wajib menjaga neraca yang jujur dalam perdagangan.',
    summaryEn:
      'Prohibits dishonest standards in measurement, weight, or volume, requiring objective fairness in all commercial exchanges.',
    operationalMandate:
      'Maintain deterministic financial calculation schemas, auditable invoices, and exact SLA measurement without distortion.',
    domains: ['finance', 'ethics', 'operations'],
    ontologyIds: ['ONT-MIZAN', 'ONT-KITABAH'],
    harmonizesWithQuranIds: ['QUR-083-001', 'QUR-002-282'],
    authorityWeight: 0.75,
  },
  {
    id: 'TAU-DEU-16-19',
    scripture: 'taurat',
    scriptureLabel: 'Taurat (Complementary Corpus)',
    role: 'complementary',
    reference: 'Taurat — Ulangan / Deuteronomy 16:19-20',
    title: 'Keadilan Imparsial & Anti-Konflik Kepentingan',
    principleTerm: 'Impartial Governance Justice',
    summaryId:
      'Tidak memutarbalikkan keadilan, tidak memihak, dan menolak suap yang membutakan penilaian rasional.',
    summaryEn:
      'Forbids distorting judgment, showing partiality, or accepting bribes that corrupt objective discernment.',
    operationalMandate:
      'Automated Local and CI Gates apply identical blocking standards to all human engineers and autonomous agents without bypasses.',
    domains: ['governance', 'ethics'],
    ontologyIds: ['ONT-AMANAH', 'ONT-MIZAN'],
    harmonizesWithQuranIds: ['QUR-004-058', 'QUR-016-090'],
    authorityWeight: 0.75,
  },
  {
    id: 'TAU-DEU-19-15',
    scripture: 'taurat',
    scriptureLabel: 'Taurat (Complementary Corpus)',
    role: 'complementary',
    reference: 'Taurat — Ulangan / Deuteronomy 19:15',
    title: 'Verifikasi Multi-Saksi Sebelum Keputusan Krusial',
    principleTerm: 'Multi-Witness Verification',
    summaryId:
      'Suatu perkara atau tuduhan tidak cukup ditetapkan oleh satu saksi tunggal, melainkan harus dikuatkan oleh beberapa bukti independen.',
    summaryEn:
      'Requires corroboration from two or more independent witnesses before establishing a binding ruling or corrective action.',
    operationalMandate:
      'Combine independent verification layers (static typecheck + unit tests + governance schema + live browser check) before release.',
    domains: ['intelligence', 'operations', 'governance'],
    ontologyIds: ['ONT-TABAYYUN', 'ONT-SHURA'],
    harmonizesWithQuranIds: ['QUR-049-006', 'QUR-002-282'],
    authorityWeight: 0.75,
  },

  // ======================== ZABUR (4 ENTRIES) ========================
  {
    id: 'ZAB-PSA-015-02',
    scripture: 'zabur',
    scriptureLabel: 'Zabur (Complementary Corpus)',
    role: 'complementary',
    reference: 'Zabur — Mazmur / Psalm 15:2-5',
    title: 'Integritas Janji, Kejujuran Hati & Anti-Riba',
    principleTerm: 'Oath Fidelity & Ethical Finance',
    summaryId:
      'Berjalan dengan integritas, berkata benar, menepati janji walau berat, serta tidak meminjamkan uang secara eksploitatif.',
    summaryEn:
      'Commends walking blamelessly, speaking truth, honoring commitments even at personal cost, and refusing exploitative lending.',
    operationalMandate:
      'Honor SLA commitments, maintain transparent contract terms, and prevent predatory pricing or hidden fee mechanics in Financial OS.',
    domains: ['finance', 'relationships', 'ethics'],
    ontologyIds: ['ONT-AMANAH', 'ONT-MIZAN'],
    harmonizesWithQuranIds: ['QUR-002-275', 'QUR-004-058'],
    authorityWeight: 0.75,
  },
  {
    id: 'ZAB-PSA-090-12',
    scripture: 'zabur',
    scriptureLabel: 'Zabur (Complementary Corpus)',
    role: 'complementary',
    reference: 'Zabur — Mazmur / Psalm 90:12',
    title: 'Kesadaran Waktu & Kebijaksanaan Perencanaan',
    principleTerm: 'Temporal Wisdom & Planning',
    summaryId:
      'Menghitung hari dan waktu secara sadar agar memperoleh hati yang bijaksana dalam menyusun prioritas.',
    summaryEn:
      'Calls for deliberate accounting of time and finite capacity to cultivate strategic wisdom in prioritization.',
    operationalMandate:
      'Enforce monotonic ISO-8601 UTC timestamps on every Plan/Task lifecycle event and prioritize roadmap work via quantitative scoring.',
    domains: ['strategy', 'operations'],
    ontologyIds: ['ONT-MUHASABAH', 'ONT-KITABAH'],
    harmonizesWithQuranIds: ['QUR-059-018'],
    authorityWeight: 0.75,
  },
  {
    id: 'ZAB-PSA-072-02',
    scripture: 'zabur',
    scriptureLabel: 'Zabur (Complementary Corpus)',
    role: 'complementary',
    reference: 'Zabur — Mazmur / Psalm 72:2-4',
    title: 'Kepemimpinan Berkeadilan & Perlindungan Pihak Rentan',
    principleTerm: 'Protective Righteous Leadership',
    summaryId:
      'Tata kelola yang adil melindungi pihak yang lemah dan mencegah penindasan struktural dalam masyarakat maupun organisasi.',
    summaryEn:
      'Defines righteous governance by its defense of the vulnerable and dismantling of oppressive structural asymmetries.',
    operationalMandate:
      'Ensure SMB and Mid-Market tenants receive sovereign data ownership, accessible interfaces, and fair open-core architecture.',
    domains: ['governance', 'relationships', 'ethics'],
    ontologyIds: ['ONT-IHSAN', 'ONT-AMANAH'],
    harmonizesWithQuranIds: ['QUR-016-090', 'QUR-004-058'],
    authorityWeight: 0.75,
  },
  {
    id: 'ZAB-PSA-119-105',
    scripture: 'zabur',
    scriptureLabel: 'Zabur (Complementary Corpus)',
    role: 'complementary',
    reference: 'Zabur — Mazmur / Psalm 119:105',
    title: 'Cahaya Pedoman dalam Pengambilan Keputusan',
    principleTerm: 'Principled Guidance Lamp',
    summaryId:
      'Prinsip kebenaran berperan sebagai pelita bagi langkah operasional harian dan terang bagi arah strategis jangka panjang.',
    summaryEn:
      'Establishes enduring moral truth as both an immediate operational lamp and a long-horizon strategic compass.',
    operationalMandate:
      'Bind autonomous agent reasoning loops to indexed enterprise rules, ADRs, and corpus guidance rather than ad-hoc prompts.',
    domains: ['intelligence', 'strategy', 'ethics'],
    ontologyIds: ['ONT-TABAYYUN', 'ONT-MUHASABAH'],
    harmonizesWithQuranIds: ['QUR-005-048', 'QUR-017-036'],
    authorityWeight: 0.75,
  },

  // ======================== INJIL (4 ENTRIES) ========================
  {
    id: 'INJ-LUK-16-10',
    scripture: 'injil',
    scriptureLabel: 'Injil (Complementary Corpus)',
    role: 'complementary',
    reference: 'Injil — Lukas / Luke 16:10',
    title: 'Amanah pada Perkara Kecil sebagai Ujian Skala Enterprise',
    principleTerm: 'Micro-Stewardship Fidelity',
    summaryId:
      'Siapa yang setia dalam perkara kecil akan setia pula dalam perkara besar; integritas diuji dari detail operasional terkecil.',
    summaryEn:
      'Teaches that faithfulness in small operational details proves readiness for enterprise-scale stewardship and trust.',
    operationalMandate:
      'Maintain zero lint warnings, clean small commits, exact input validation, and verified seed integrity at every micro-task level.',
    domains: ['operations', 'architecture', 'governance'],
    ontologyIds: ['ONT-AMANAH', 'ONT-ITQAN'],
    harmonizesWithQuranIds: ['QUR-004-058', 'QUR-067-003'],
    authorityWeight: 0.75,
  },
  {
    id: 'INJ-LUK-14-28',
    scripture: 'injil',
    scriptureLabel: 'Injil (Complementary Corpus)',
    role: 'complementary',
    reference: 'Injil — Lukas / Luke 14:28',
    title: 'Kalkulasi Biaya & Perencanaan Arsitektur Sebelum Membangun',
    principleTerm: 'Architectural Cost & Feasibility Planning',
    summaryId:
      'Sebelum membangun menara, duduklah terlebih dahulu menghitung anggaran dan kesiapan agar pekerjaan tuntas sempurna.',
    summaryEn:
      'Advises sitting down first to estimate architectural cost, dependencies, and capacity before commencing construction.',
    operationalMandate:
      'Require a validated Plan JSON, ADR, dependency graph, and Scoring Matrix evaluation before writing production code.',
    domains: ['architecture', 'strategy', 'finance'],
    ontologyIds: ['ONT-MUHASABAH', 'ONT-ITQAN'],
    harmonizesWithQuranIds: ['QUR-059-018', 'QUR-067-003'],
    authorityWeight: 0.75,
  },
  {
    id: 'INJ-MAT-07-12',
    scripture: 'injil',
    scriptureLabel: 'Injil (Complementary Corpus)',
    role: 'complementary',
    reference: 'Injil — Matius / Matthew 7:12',
    title: 'Prinsip Timbal Balik Etis dalam Relasi Bisnis',
    principleTerm: 'Ethical Reciprocity',
    summaryId:
      'Perlakukan pelanggan, mitra, dan rekan kerja sebagaimana kita ingin diperlakukan secara bermartabat dan adil.',
    summaryEn:
      'Establishes ethical reciprocity as the universal relational standard across customer, partner, and team interactions.',
    operationalMandate:
      'Design transparent UX, respectful data privacy, and fair partner revenue models across Relationship OS and Marketplace ecosystems.',
    domains: ['relationships', 'ethics'],
    ontologyIds: ['ONT-IHSAN', 'ONT-SHURA'],
    harmonizesWithQuranIds: ['QUR-016-090', 'QUR-005-048'],
    authorityWeight: 0.75,
  },
  {
    id: 'INJ-MAT-25-21',
    scripture: 'injil',
    scriptureLabel: 'Injil (Complementary Corpus)',
    role: 'complementary',
    reference: 'Injil — Matius / Matthew 25:21',
    title: 'Stewardship Produktif atas Sumber Daya & Kapasitas',
    principleTerm: 'Productive Resource Stewardship',
    summaryId:
      'Pengelolaan sumber daya yang dipercayakan secara produktif, terukur, dan bertanggung jawab menghasilkan pertumbuhan berkelanjutan.',
    summaryEn:
      'Rewards faithful, productive multiplication of entrusted resources and organizational capacity under clear accountability.',
    operationalMandate:
      'Optimize Resource OS utilization, autonomous workflow throughput, and measurable business ROI while preserving ethical guardrails.',
    domains: ['finance', 'operations', 'strategy'],
    ontologyIds: ['ONT-AMANAH', 'ONT-MIZAN', 'ONT-IHSAN'],
    harmonizesWithQuranIds: ['QUR-028-026', 'QUR-002-275'],
    authorityWeight: 0.75,
  },
];
