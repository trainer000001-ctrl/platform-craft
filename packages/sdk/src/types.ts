export interface CraftSdkConfig {
  baseUrl?: string;
  companyId?: string;
  sessionToken?: string | null;
  onUnauthorized?: () => void;
  credentials?: RequestCredentials;
  clientVersion?: string;
}

export interface AttachmentUploadOptions {
  name: string;
  mimetype: string;
  contentBase64: string;
}

export interface DecisionAuditFilterParams {
  q?: string;
  source?: string;
  verdict?: string;
}

export interface FieldAuditFilterParams {
  q?: string;
  model?: string;
  method?: string;
}

export interface CorpusSearchParams {
  q?: string;
  scripture?: string;
  domain?: string;
  ontology?: string;
}
