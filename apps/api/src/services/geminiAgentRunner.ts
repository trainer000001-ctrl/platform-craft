import { GoogleGenAI } from '@google/genai';
import type {
  AiAgentDto,
  DomainId,
  LiveFinancialKpiDto,
  WorkflowDto,
} from '@craft/contract';
import { ALL_CORPUS_ENTRIES, DIVINE_ONTOLOGY_NODES } from '@craft/divine-corpus';
import {
  inferDomainForDepartment,
  sanitizeValidCitations,
  sanitizeValidOntologyNodes,
} from './corpusRuntimeGate';

export const LIVE_AGENT_MODEL = 'gemini-4-hydrogen';

export class GeminiAgentError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'GeminiAgentError';
  }
}

export interface RawProposedAction {
  title: string;
  rationale: string;
  operation: 'web_save' | 'action' | 'chatter';
  model: string;
  recordId?: string;
  actionName?: string;
  values?: Record<string, unknown>;
  chatterBody?: string;
}

export interface AgentBriefOutput {
  model: string;
  domainId: DomainId;
  summary: string;
  actionSteps: string[];
  riskNotes: string[];
  citedVerseIds: string[];
  ontologyNodes: string[];
  proposedActions: RawProposedAction[];
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiAgentError(
      503,
      'AI_KEY_MISSING',
      'Gemini API key is not configured on the server. Configure GEMINI_API_KEY in Settings > Secrets to execute live AI agents.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const AGENT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Concise 2-3 sentence executive plan grounded in company KPIs and scriptural principles.',
    },
    actionSteps: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 5 concrete operational execution steps.',
    },
    riskNotes: {
      type: 'array',
      items: { type: 'string' },
      description: '1 to 3 governance, financial, or security guardrails to verify.',
    },
    citedVerseIds: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 exact corpus entry IDs from the provided dataset, always including at least one QUR-* ID.',
    },
    recommendedOntologyNodes: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 exact ontology node IDs from the provided ontology list (e.g. ONT-AMANAH, ONT-KITABAH).',
    },
    proposedActions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short action button/card title.' },
          rationale: { type: 'string', description: '1 sentence reason grounded in KPIs and Corpus.' },
          operation: { type: 'string', enum: ['web_save', 'action', 'chatter'] },
          model: {
            type: 'string',
            enum: [
              'finance.invoice',
              'workflow.pipeline',
              'organization.unit',
              'resources.asset',
              'relationships.account',
              'communication.thread',
              'integrations.connector',
              'engineering.job',
            ],
          },
          recordId: { type: 'string', description: 'Exact existing record ID from context if updating/acting/commenting.' },
          actionName: { type: 'string', description: 'Declared model action name when operation=action (e.g. approve_invoice, advance_step, sync_item, toggle_hiring, trigger_deploy).' },
          valuesJson: { type: 'string', description: 'JSON object string of fields to save when operation=web_save.' },
          chatterBody: { type: 'string', description: 'Note text when operation=chatter.' },
        },
        required: ['title', 'rationale', 'operation', 'model'],
      },
      description: '1 to 3 concrete ORM mutations or chatter proposals for human Corpus-Gated approval.',
    },
  },
  required: [
    'summary',
    'actionSteps',
    'riskNotes',
    'citedVerseIds',
    'recommendedOntologyNodes',
    'proposedActions',
  ],
};

export async function runLiveGeminiAgent(params: {
  agent: AiAgentDto;
  objective: string;
  domainId?: DomainId;
  liveKpis: LiveFinancialKpiDto;
  workflows: WorkflowDto[];
  recordContext?: string;
}): Promise<AgentBriefOutput> {
  const ai = getGeminiClient();
  const domainId = params.domainId ?? inferDomainForDepartment(params.agent.department);

  const relevantCorpus = ALL_CORPUS_ENTRIES.filter(
    (entry) => entry.domains.includes(domainId) || entry.scripture === 'quran',
  )
    .slice(0, 14)
    .map(
      (e) =>
        `${e.id} [${e.scripture.toUpperCase()} · ${e.reference}]: ${e.title} — ${e.operationalMandate}`,
    )
    .join('\n');

  const ontologyCatalog = DIVINE_ONTOLOGY_NODES.map(
    (n) => `${n.id} (${n.arabicTerm} / ${n.latinName}): ${n.definitionEn}`,
  ).join('\n');

  const workflowSummary = params.workflows
    .slice(0, 5)
    .map((w) => `- ${w.id}: ${w.title} (${w.department}): ${w.status} at ${w.progress}%`)
    .join('\n');

  const systemInstruction = [
    `You are ${params.agent.name}, an autonomous enterprise agent in CRAFT Company OS.`,
    `Department: ${params.agent.department}. Role: ${params.agent.role}. Target Domain: ${domainId}.`,
    'You MUST ground your operational plan in live company ledger KPIs and cite exact corpus IDs from the provided 4-Kitab dataset (always including at least one Al-Qur\'an QUR-* primary anchor).',
    'Propose 1 to 3 concrete ORM actions in proposedActions referencing real record IDs from context (for example approve_invoice on finance.invoice, advance_step on workflow.pipeline, web_save updates, or chatter notes). Never invent fake record IDs.',
    'Keep summary crisp (2-3 sentences), actionSteps actionable (3-5 items), and riskNotes focused on auditability, security, and financial precision.',
  ].join('\n');

  const prompt = [
    `OBJECTIVE: ${params.objective}`,
    '',
    'LIVE FINANCIAL OS & OPERATIONS SNAPSHOT:',
    `- Settled Revenue: $${params.liveKpis.settledRevenue.toLocaleString('en-US')}`,
    `- Approved Revenue: $${params.liveKpis.approvedRevenue.toLocaleString('en-US')}`,
    `- Pending Receivables: $${params.liveKpis.pendingReceivables.toLocaleString('en-US')}`,
    `- Operating Expenses: $${params.liveKpis.operatingExpenses.toLocaleString('en-US')}`,
    `- Net Treasury: $${params.liveKpis.netTreasury.toLocaleString('en-US')}`,
    `- Active Customers: ${params.liveKpis.activeCustomersCount}, Resource Utilization: ${params.liveKpis.avgResourceUtilization}%, Workflow Throughput: ${params.liveKpis.workflowThroughput}%`,
    '',
    'ACTIVE WORKFLOWS:',
    workflowSummary || '- None',
    ...(params.recordContext ? ['', 'ACTIVE COMPANY RECORDS (use exact IDs):', params.recordContext] : []),
    '',
    'DIVINE CORPUS CATALOG (cite exact IDs only):',
    relevantCorpus,
    '',
    'ONTOLOGY NODES (cite exact IDs only):',
    ontologyCatalog,
  ].join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: LIVE_AGENT_MODEL,
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: AGENT_RESPONSE_SCHEMA,
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      throw new GeminiAgentError(
        502,
        'AI_EMPTY_RESPONSE',
        'Live AI agent returned an empty response. Please retry.',
      );
    }

    const parsed = JSON.parse(rawText) as {
      summary?: string;
      actionSteps?: string[];
      riskNotes?: string[];
      citedVerseIds?: string[];
      recommendedOntologyNodes?: string[];
      proposedActions?: Array<{
        title?: string;
        rationale?: string;
        operation?: string;
        model?: string;
        recordId?: string;
        actionName?: string;
        valuesJson?: string;
        chatterBody?: string;
      }>;
    };

    const citedVerseIds = sanitizeValidCitations(
      Array.isArray(parsed.citedVerseIds) ? parsed.citedVerseIds : [],
      domainId,
    );
    const ontologyNodes = sanitizeValidOntologyNodes(
      Array.isArray(parsed.recommendedOntologyNodes)
        ? parsed.recommendedOntologyNodes
        : [],
      domainId,
    );

    const proposedActions: RawProposedAction[] = Array.isArray(parsed.proposedActions)
      ? parsed.proposedActions
          .slice(0, 3)
          .map((item): RawProposedAction | null => {
            const op =
              item.operation === 'action' ||
              item.operation === 'web_save' ||
              item.operation === 'chatter'
                ? item.operation
                : null;
            if (!op || !item.model || !item.title) return null;
            let values: Record<string, unknown> | undefined;
            if (typeof item.valuesJson === 'string' && item.valuesJson.trim()) {
              try {
                const decoded = JSON.parse(item.valuesJson);
                if (decoded && typeof decoded === 'object' && !Array.isArray(decoded)) {
                  values = decoded as Record<string, unknown>;
                }
              } catch {
                values = undefined;
              }
            }
            return {
              title: String(item.title).trim().slice(0, 140),
              rationale: String(item.rationale ?? '').trim().slice(0, 280),
              operation: op,
              model: String(item.model).trim(),
              recordId: item.recordId ? String(item.recordId).trim() : undefined,
              actionName: item.actionName ? String(item.actionName).trim() : undefined,
              values,
              chatterBody: item.chatterBody ? String(item.chatterBody).trim() : undefined,
            };
          })
          .filter((v): v is RawProposedAction => v !== null)
      : [];

    return {
      model: LIVE_AGENT_MODEL,
      domainId,
      summary:
        typeof parsed.summary === 'string' && parsed.summary.trim()
          ? parsed.summary.trim()
          : `Prepared corpus-grounded execution plan for "${params.objective}".`,
      actionSteps: Array.isArray(parsed.actionSteps)
        ? parsed.actionSteps.map((s) => String(s).trim()).filter(Boolean).slice(0, 6)
        : [],
      riskNotes: Array.isArray(parsed.riskNotes)
        ? parsed.riskNotes.map((s) => String(s).trim()).filter(Boolean).slice(0, 4)
        : [],
      citedVerseIds,
      ontologyNodes,
      proposedActions,
    };
  } catch (err) {
    if (err instanceof GeminiAgentError) throw err;
    const message = err instanceof Error ? err.message : 'Upstream Gemini API failure.';
    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      throw new GeminiAgentError(
        429,
        'AI_QUOTA_EXCEEDED',
        'Gemini API quota limit reached. Please retry shortly or verify your quota in Settings > Secrets.',
      );
    }
    if (message.includes('403') || message.includes('API_KEY_INVALID') || message.includes('400')) {
      throw new GeminiAgentError(
        502,
        'AI_KEY_INVALID',
        'Unable to authenticate with Gemini API. Verify GEMINI_API_KEY in Settings > Secrets.',
      );
    }
    throw new GeminiAgentError(
      502,
      'AI_UPSTREAM_ERROR',
      `Live AI agent execution failed: ${message}`,
    );
  }
}
