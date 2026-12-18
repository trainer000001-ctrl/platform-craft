import type { DomainId, OntologyNodeDto } from '@craft/contract';

export type CanvasLensId = 'workflow' | 'agent' | 'ontology' | 'org';

export type SemanticZoomTier = 'macro' | 'standard' | 'detail';

export type CanvasAccent =
  | 'primary'
  | 'telemetry'
  | 'positive'
  | 'warning'
  | 'critical'
  | 'violet';

export interface CanvasSpatialNodeData extends Record<string, unknown> {
  nodeId: string;
  lens: CanvasLensId;
  category: string;
  title: string;
  subtitle: string;
  metric?: string;
  status?: string;
  accent: CanvasAccent;
  width: number;
  height: number;
  model?: string;
  recordId?: string;
  agentId?: string;
  ontologyId?: string;
  domainId?: DomainId;
  scriptureId?: string;
  controls?: string[];
  tags?: string[];
  highlighted?: boolean;
}

export interface CanvasSpatialEdgeData extends Record<string, unknown> {
  label?: string;
  relationType?: OntologyNodeDto['relations'][number]['type'] | string;
  accent?: CanvasAccent;
  dashed?: boolean;
}

export interface CanvasNodeBlueprint {
  id: string;
  data: CanvasSpatialNodeData;
}

export interface CanvasEdgeBlueprint {
  id: string;
  source: string;
  target: string;
  label?: string;
  animated?: boolean;
  data?: CanvasSpatialEdgeData;
}

export interface CanvasGraphBlueprint {
  lens: CanvasLensId;
  direction: 'RIGHT' | 'DOWN';
  algorithm: 'layered' | 'stress';
  nodes: CanvasNodeBlueprint[];
  edges: CanvasEdgeBlueprint[];
}
