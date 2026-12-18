import type { WorkflowDto } from '@craft/contract';
import type {
  CanvasAccent,
  CanvasEdgeBlueprint,
  CanvasGraphBlueprint,
  CanvasNodeBlueprint,
} from '../types';

export interface WorkflowStepInput {
  id: string;
  pipelineId?: string;
  name?: string;
  sequence?: number;
  status?: string;
}

function accentForStatus(status?: string): CanvasAccent {
  const s = (status ?? '').toLowerCase();
  if (s === 'completed' || s === 'done') return 'positive';
  if (s === 'failed' || s === 'blocked') return 'critical';
  if (s === 'running' || s === 'active') return 'primary';
  return 'warning';
}

/**
 * Pure projection of workflow.pipeline + workflow.pipeline.step (One2many) records
 * into a deterministic DAG with ordered step chains.
 */
export function buildWorkflowDagGraph(
  workflows: WorkflowDto[],
  stepRecords: Array<Record<string, unknown>> = [],
): CanvasGraphBlueprint {
  const nodes: CanvasNodeBlueprint[] = [];
  const edges: CanvasEdgeBlueprint[] = [];

  const stepsByPipeline = new Map<string, WorkflowStepInput[]>();
  for (const raw of stepRecords) {
    const id = String(raw.id ?? '');
    const pipelineId = String(raw.pipelineId ?? '');
    if (!id || !pipelineId) continue;
    const list = stepsByPipeline.get(pipelineId) ?? [];
    list.push({
      id,
      pipelineId,
      name: String(raw.name ?? `Step ${id}`),
      sequence: Number(raw.sequence ?? 10),
      status: String(raw.status ?? 'Pending'),
    });
    stepsByPipeline.set(pipelineId, list);
  }

  for (const wf of workflows) {
    const pipelineNodeId = `wf-${wf.id}`;
    nodes.push({
      id: pipelineNodeId,
      data: {
        nodeId: pipelineNodeId,
        lens: 'workflow',
        category: `${wf.department} Pipeline`,
        title: wf.title,
        subtitle: `Owner: ${wf.owner}`,
        metric: `${wf.progress}% (${wf.stepsCompleted}/${wf.stepsTotal} steps)`,
        status: wf.status,
        accent: accentForStatus(wf.status),
        width: 248,
        height: 102,
        model: 'workflow.pipeline',
        recordId: wf.id,
        tags: [wf.department, wf.lastUpdated],
      },
    });

    const realSteps = (stepsByPipeline.get(wf.id) ?? []).slice().sort(
      (a, b) => (a.sequence ?? 0) - (b.sequence ?? 0),
    );

    if (realSteps.length > 0) {
      let prevId = pipelineNodeId;
      for (const step of realSteps) {
        const stepNodeId = `step-${step.id}`;
        nodes.push({
          id: stepNodeId,
          data: {
            nodeId: stepNodeId,
            lens: 'workflow',
            category: `Step #${step.sequence ?? 10}`,
            title: step.name ?? 'Pipeline Step',
            subtitle: `Pipeline: ${wf.title}`,
            metric: step.status ?? 'Pending',
            status: step.status ?? 'Pending',
            accent: accentForStatus(step.status),
            width: 224,
            height: 88,
            model: 'workflow.pipeline.step',
            recordId: step.id,
            tags: [`seq:${step.sequence ?? 10}`],
          },
        });
        edges.push({
          id: `e-${prevId}-${stepNodeId}`,
          source: prevId,
          target: stepNodeId,
          label: prevId === pipelineNodeId ? 'starts' : 'next',
          animated: step.status === 'Pending' && wf.status === 'Running',
          data: { accent: accentForStatus(step.status) },
        });
        prevId = stepNodeId;
      }
    } else {
      const total = Math.max(1, Math.min(4, wf.stepsTotal || 2));
      let prevId = pipelineNodeId;
      for (let i = 1; i <= total; i += 1) {
        const stepNodeId = `vstep-${wf.id}-${i}`;
        const stepStatus = i <= wf.stepsCompleted ? 'Done' : 'Pending';
        nodes.push({
          id: stepNodeId,
          data: {
            nodeId: stepNodeId,
            lens: 'workflow',
            category: `Stage ${i}/${wf.stepsTotal || total}`,
            title: `Execution Phase ${i}`,
            subtitle: wf.title,
            metric: stepStatus,
            status: stepStatus,
            accent: accentForStatus(stepStatus),
            width: 210,
            height: 84,
            model: 'workflow.pipeline',
            recordId: wf.id,
          },
        });
        edges.push({
          id: `e-${prevId}-${stepNodeId}`,
          source: prevId,
          target: stepNodeId,
          label: `phase ${i}`,
          animated: stepStatus === 'Pending' && wf.status === 'Running',
          data: { accent: accentForStatus(stepStatus), dashed: true },
        });
        prevId = stepNodeId;
      }
    }
  }

  return {
    lens: 'workflow',
    direction: 'RIGHT',
    algorithm: 'layered',
    nodes,
    edges,
  };
}
