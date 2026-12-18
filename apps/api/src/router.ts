import express, { NextFunction, Request, Response } from 'express';
import {
  ActivityScheduleInputSchema,
  AdminAccessUpdateInputSchema,
  AdminSequenceUpdateInputSchema,
  AdminUserCreateInputSchema,
  AdminUserUpdateInputSchema,
  AgentApplyActionInputSchema,
  AgentExecuteInputSchema,
  ApiErrorEnvelope,
  AuthClaimAdminInputSchema,
  AuthDemoLoginInputSchema,
  AuthLoginInputSchema,
  AttachmentUploadInputSchema,
  ChatterPostInputSchema,
  CorpusSearchQuerySchema,
  DecisionAuditQuerySchema,
  FieldAuditQuerySchema,
  GateRunInputSchema,
  IrRuleCreateInputSchema,
  IrRuleUpdateInputSchema,
  ModelActionInputSchema,
  OnchangeInputSchema,
  ReadGroupInputSchema,
  ReadGroupRequest,
  SafeIdentifierSchema,
  StreamEventDto,
  UnlinkInputSchema,
  WebSaveInputSchema,
  WebSearchReadInputSchema,
  WebSearchReadRequest,
  WorkItemScoreInputSchema,
  WorkspaceCreateInputSchema,
} from '@craft/contract';
import type { CraftEnv } from '@craft/addon-base';
import { evaluateWorkItem, searchCorpus } from '@craft/divine-corpus';
import {
  AccessDeniedError,
  AddonKernel,
  AuthError,
  CorpusGateBlockedError,
} from './kernel/AddonKernel';
import { serializeFieldAuditsCsv } from './kernel/OrmEngine';
import { serializeDecisionAuditsCsv } from './services/corpusRuntimeGate';
import { GeminiAgentError } from './services/geminiAgentRunner';
import { governanceService } from './services/governanceService';
import {
  AUTH_COOKIE_NAME,
  clearAuthCookie,
  parseCookies,
  setAuthCookie,
} from './services/authSessionService';

interface AuthedRequest extends Request {
  craftEnv?: CraftEnv;
}

function ok<T>(res: Response, data: T, status = 200) {
  res.status(status).json({ ok: true, data });
}

function fail(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: ApiErrorEnvelope['error']['details'],
) {
  res.status(status).json({
    ok: false,
    error: details ? { code, message, details } : { code, message },
  } satisfies ApiErrorEnvelope);
}

function createRateGuard(maxPerMinute: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || 'local';
    const now = Date.now();
    if (buckets.size > 1000) {
      for (const [k, v] of buckets.entries()) {
        if (v.resetAt <= now) buckets.delete(k);
      }
    }
    const entry = buckets.get(key);
    if (!entry || entry.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + 60_000 });
      return next();
    }
    if (entry.count >= maxPerMinute) {
      return fail(res, 429, 'RATE_LIMITED', 'Too many requests. Please try again shortly.');
    }
    entry.count += 1;
    next();
  };
}

function validateIdParam(value: string): boolean {
  return SafeIdentifierSchema.safeParse(value).success;
}

export function createApiRouter(kernel: AddonKernel): express.Router {
  const router = express.Router();
  const writeRateGuard = createRateGuard(120);
  const authRateGuard = createRateGuard(20);

  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  router.use(express.json({ limit: '5mb' }));

  // -------------------- Public Auth & Health Routes --------------------

  router.get('/health', (_req, res) => {
    const meta = kernel.getBootstrapMetadata();
    ok(res, {
      status: 'healthy',
      version: meta.version,
      addonsLoaded: meta.addons.length,
      modelsRegistered: Object.keys(meta.models).length,
    });
  });

  router.get('/auth/status', async (req, res) => {
    try {
      let authHeader = req.header('authorization') ?? undefined;
      if (!authHeader && req.headers.cookie) {
        const cookies = parseCookies(req.headers.cookie);
        if (cookies[AUTH_COOKIE_NAME]) {
          authHeader = cookies[AUTH_COOKIE_NAME];
        }
      }
      const companyId = req.header('x-craft-company-id') ?? undefined;
      ok(res, await kernel.getAuthStatus(authHeader, companyId));
    } catch (err) {
      console.error('[api] auth status error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to inspect authentication status.');
    }
  });

  router.post('/auth/claim-admin', authRateGuard, async (req, res) => {
    const parsed = AuthClaimAdminInputSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return fail(
        res,
        400,
        'VALIDATION_FAILED',
        parsed.error.issues[0]?.message ?? 'Invalid administrator setup payload.',
      );
    }
    try {
      const isSecure = Boolean(req.secure || req.header('x-forwarded-proto') === 'https');
      const session = await kernel.claimInitialAdmin(parsed.data);
      setAuthCookie(res, session.token, isSecure);
      ok(res, session, 201);
    } catch (err) {
      if (err instanceof AuthError) {
        return fail(res, err.status, err.code, err.message);
      }
      console.error('[api] claim-admin error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to initialize administrator account.');
    }
  });

  router.post('/auth/login', authRateGuard, async (req, res) => {
    const parsed = AuthLoginInputSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_FAILED', 'Valid login and password are required.');
    }
    try {
      const isSecure = Boolean(req.secure || req.header('x-forwarded-proto') === 'https');
      const session = await kernel.login(parsed.data);
      setAuthCookie(res, session.token, isSecure);
      ok(res, session);
    } catch (err) {
      if (err instanceof AuthError) {
        return fail(res, err.status, err.code, err.message);
      }
      console.error('[api] login error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to authenticate user.');
    }
  });

  router.post('/auth/demo-login', authRateGuard, async (req, res) => {
    const parsed = AuthDemoLoginInputSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_FAILED', 'Invalid demo account selection.');
    }
    try {
      const isSecure = Boolean(req.secure || req.header('x-forwarded-proto') === 'https');
      const session = await kernel.demoLogin(parsed.data);
      setAuthCookie(res, session.token, isSecure);
      ok(res, session);
    } catch (err) {
      if (err instanceof AuthError) {
        return fail(res, err.status, err.code, err.message);
      }
      console.error('[api] demo-login error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to initialize demo session.');
    }
  });

  router.post('/auth/logout', (req, res) => {
    let authHeader = req.header('authorization') ?? undefined;
    if (!authHeader && req.headers.cookie) {
      const cookies = parseCookies(req.headers.cookie);
      if (cookies[AUTH_COOKIE_NAME]) {
        authHeader = cookies[AUTH_COOKIE_NAME];
      }
    }
    kernel.logout(authHeader);
    const isSecure = Boolean(req.secure || req.header('x-forwarded-proto') === 'https');
    clearAuthCookie(res, isSecure);
    ok(res, { signedOut: true });
  });

  // -------------------- Authenticated Middleware (CraftEnv) --------------------

  const requireAuth = async (req: AuthedRequest, res: Response, next: NextFunction) => {
    try {
      let rawToken = req.header('authorization') ?? '';
      if (!rawToken && req.headers.cookie) {
        const cookies = parseCookies(req.headers.cookie);
        if (cookies[AUTH_COOKIE_NAME]) {
          rawToken = cookies[AUTH_COOKIE_NAME];
        }
      }
      const requestedCompany = req.header('x-craft-company-id') ?? undefined;
      if (requestedCompany && !validateIdParam(requestedCompany)) {
        return fail(res, 400, 'INVALID_COMPANY_ID', 'Invalid X-Craft-Company-Id header.');
      }

      // CSRF check if using cookie-based auth on mutating requests
      const isCookieAuth = !req.header('authorization') && Boolean(req.headers.cookie);
      if (isCookieAuth && ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) {
        const clientHeader = req.header('x-craft-client') ?? '';
        const origin = req.header('origin') ?? '';
        const host = req.header('host') ?? '';
        const isClientValid = clientHeader.startsWith('craft-sdk/');
        const isOriginValid =
          origin && (origin.includes(host) || origin.includes('localhost') || origin.includes('127.0.0.1'));
        if (!isClientValid && !isOriginValid) {
          return fail(res, 403, 'CSRF_BLOCKED', 'Cross-site request blocked: missing valid client header or origin.');
        }
      }

      req.craftEnv = await kernel.authenticateRequest(rawToken, requestedCompany);
      next();
    } catch (err) {
      if (err instanceof AuthError) {
        return fail(res, err.status, err.code, err.message);
      }
      fail(res, 401, 'AUTH_REQUIRED', 'Authentication is required.');
    }
  };

  router.use(requireAuth);

  router.get('/auth/me', (req: AuthedRequest, res) => {
    ok(res, req.craftEnv!.toDto());
  });

  // Metadata bootstrap & single-model schema lookup
  router.get('/meta/bootstrap', (req: AuthedRequest, res) =>
    ok(res, kernel.getBootstrapMetadata(req.craftEnv)),
  );

  router.get('/meta/models/:model', (req, res) => {
    if (!validateIdParam(req.params.model)) {
      return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid model identifier.');
    }
    const metadata = kernel.getModelMetadata(req.params.model);
    if (!metadata) return fail(res, 404, 'MODEL_NOT_FOUND', 'Requested model is not registered.');
    ok(res, metadata);
  });

  // Multi-company scoped dashboard snapshot
  router.get('/dashboard', async (req: AuthedRequest, res) => {
    try {
      ok(res, await kernel.getDashboardSnapshot(req.craftEnv!));
    } catch (err) {
      console.error('[api] dashboard error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to load dashboard state.');
    }
  });

  // -------------------- Odoo-Parity Unified Web RPC (/orm/:model/*) --------------------

  router.post('/orm/:model/get_views', async (req: AuthedRequest, res) => {
    const { model } = req.params;
    if (!validateIdParam(model) || !kernel.getModelMetadata(model)) {
      return fail(res, 404, 'MODEL_NOT_FOUND', 'Requested model is not registered.');
    }
    try {
      ok(res, await kernel.getViews(req.craftEnv!, model));
    } catch (err) {
      console.error('[api] get_views error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to load model views.');
    }
  });

  router.post('/orm/:model/fields_get', async (req: AuthedRequest, res) => {
    const { model } = req.params;
    if (!validateIdParam(model) || !kernel.getModelMetadata(model)) {
      return fail(res, 404, 'MODEL_NOT_FOUND', 'Requested model is not registered.');
    }
    try {
      const views = await kernel.getViews(req.craftEnv!, model);
      ok(res, { fields: views.metadata.fields, permissions: views.permissions });
    } catch (err) {
      console.error('[api] fields_get error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to load field definitions.');
    }
  });

  router.post('/orm/:model/web_search_read', async (req: AuthedRequest, res) => {
    const { model } = req.params;
    if (!validateIdParam(model) || !kernel.getModelMetadata(model)) {
      return fail(res, 404, 'MODEL_NOT_FOUND', 'Requested model is not registered.');
    }
    const parsed = WebSearchReadInputSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return fail(res, 400, 'INVALID_PAYLOAD', 'Invalid search query specification.');
    }
    try {
      ok(
        res,
        await kernel.webSearchRead(req.craftEnv!, model, {
          domain: parsed.data.domain as WebSearchReadRequest['domain'],
          search: parsed.data.search,
          order: parsed.data.order,
          limit: parsed.data.limit,
          offset: parsed.data.offset,
          groupBy: parsed.data.groupBy,
          includeArchived: parsed.data.includeArchived,
        }),
      );
    } catch (err) {
      if (err instanceof AccessDeniedError) {
        return fail(res, 403, 'ACCESS_DENIED', err.message);
      }
      const msg = err instanceof Error ? err.message : 'Unable to execute web_search_read.';
      if (msg.includes('domain')) {
        return fail(res, 400, 'INVALID_DOMAIN', msg);
      }
      console.error('[api] web_search_read error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to query model records.');
    }
  });

  router.get('/orm/:model/records/:id', async (req: AuthedRequest, res) => {
    const { model, id } = req.params;
    if (!validateIdParam(model) || !validateIdParam(id)) {
      return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid route identifier.');
    }
    if (!kernel.getModelMetadata(model)) {
      return fail(res, 404, 'MODEL_NOT_FOUND', 'Requested model is not registered.');
    }
    try {
      const detail = await kernel.readRecord(req.craftEnv!, model, id);
      if (!detail) return fail(res, 404, 'RECORD_NOT_FOUND', 'Record not found.');
      ok(res, detail);
    } catch (err) {
      if (err instanceof AccessDeniedError) {
        return fail(res, 403, 'ACCESS_DENIED', err.message);
      }
      console.error('[api] readRecord error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to read record.');
    }
  });

  router.post('/orm/:model/onchange', async (req: AuthedRequest, res) => {
    const { model } = req.params;
    if (!validateIdParam(model) || !kernel.getModelMetadata(model)) {
      return fail(res, 404, 'MODEL_NOT_FOUND', 'Requested model is not registered.');
    }
    const parsed = OnchangeInputSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return fail(res, 400, 'INVALID_PAYLOAD', 'Invalid onchange payload.');
    }
    try {
      ok(res, await kernel.onchange(req.craftEnv!, model, parsed.data));
    } catch (err) {
      console.error('[api] onchange error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to evaluate onchange hooks.');
    }
  });

  router.post('/orm/:model/web_save', writeRateGuard, async (req: AuthedRequest, res) => {
    const { model } = req.params;
    if (!validateIdParam(model) || !kernel.getModelMetadata(model)) {
      return fail(res, 404, 'MODEL_NOT_FOUND', 'Requested model is not registered.');
    }
    const parsed = WebSaveInputSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_FAILED', 'Invalid save payload.');
    }
    try {
      const result = await kernel.webSave(req.craftEnv!, model, parsed.data);
      if (result.errors) {
        return fail(
          res,
          400,
          'VALIDATION_FAILED',
          'Record payload failed metadata schema validation.',
          result.errors,
        );
      }
      ok(res, result, parsed.data.id ? 200 : 201);
    } catch (err) {
      if (err instanceof AccessDeniedError) {
        return fail(res, 403, 'ACCESS_DENIED', err.message);
      }
      if (err instanceof CorpusGateBlockedError) {
        return fail(res, 422, 'CORPUS_GATE_BLOCKED', err.message, {
          auditId: err.auditRecord.id,
          verdict: err.auditRecord.verdict,
          grade: err.auditRecord.grade,
        });
      }
      console.error('[api] web_save error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to save record.');
    }
  });

  router.post('/orm/:model/read_group', async (req: AuthedRequest, res) => {
    const { model } = req.params;
    if (!validateIdParam(model) || !kernel.getModelMetadata(model)) {
      return fail(res, 404, 'MODEL_NOT_FOUND', 'Requested model is not registered.');
    }
    const parsed = ReadGroupInputSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return fail(res, 400, 'INVALID_PAYLOAD', 'Invalid read_group parameters.');
    }
    try {
      ok(
        res,
        await kernel.readGroup(req.craftEnv!, model, {
          domain: parsed.data.domain as ReadGroupRequest['domain'],
          groupBy: parsed.data.groupBy,
          measures: parsed.data.measures,
          includeArchived: parsed.data.includeArchived,
        }),
      );
    } catch (err) {
      if (err instanceof AccessDeniedError) {
        return fail(res, 403, 'ACCESS_DENIED', err.message);
      }
      console.error('[api] read_group error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to compute grouped analytics.');
    }
  });

  router.post('/orm/:model/unlink', writeRateGuard, async (req: AuthedRequest, res) => {
    const { model } = req.params;
    if (!validateIdParam(model) || !kernel.getModelMetadata(model)) {
      return fail(res, 404, 'MODEL_NOT_FOUND', 'Requested model is not registered.');
    }
    const parsed = UnlinkInputSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return fail(res, 400, 'INVALID_PAYLOAD', 'Invalid unlink request.');
    }
    try {
      ok(
        res,
        await kernel.unlinkOrArchive(
          req.craftEnv!,
          model,
          parsed.data.ids,
          parsed.data.mode,
        ),
      );
    } catch (err) {
      if (err instanceof AccessDeniedError) {
        return fail(res, 403, 'ACCESS_DENIED', err.message);
      }
      console.error('[api] unlink error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to remove or archive records.');
    }
  });

  router.post(
    '/orm/:model/records/:id/chatter',
    writeRateGuard,
    async (req: AuthedRequest, res) => {
      const { model, id } = req.params;
      if (!validateIdParam(model) || !validateIdParam(id) || !kernel.getModelMetadata(model)) {
        return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid model or record identifier.');
      }
      const parsed = ChatterPostInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        return fail(res, 400, 'VALIDATION_FAILED', 'Chatter note cannot be empty.');
      }
      try {
        ok(
          res,
          await kernel.postChatterMessage(
            req.craftEnv!,
            model,
            id,
            parsed.data.body,
            parsed.data.messageType,
          ),
          201,
        );
      } catch (err) {
        if (err instanceof AccessDeniedError) {
          return fail(res, 403, 'ACCESS_DENIED', err.message);
        }
        console.error('[api] chatter error:', err);
        fail(res, 500, 'INTERNAL_ERROR', 'Unable to post Chatter message.');
      }
    },
  );

  router.post(
    '/orm/:model/records/:id/activities',
    writeRateGuard,
    async (req: AuthedRequest, res) => {
      const { model, id } = req.params;
      if (!validateIdParam(model) || !validateIdParam(id) || !kernel.getModelMetadata(model)) {
        return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid model or record identifier.');
      }
      const parsed = ActivityScheduleInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        return fail(res, 400, 'VALIDATION_FAILED', 'Activity summary and due date required.');
      }
      try {
        ok(
          res,
          await kernel.scheduleActivity(req.craftEnv!, model, id, parsed.data),
          201,
        );
      } catch (err) {
        if (err instanceof AccessDeniedError) {
          return fail(res, 403, 'ACCESS_DENIED', err.message);
        }
        console.error('[api] activity error:', err);
        fail(res, 500, 'INTERNAL_ERROR', 'Unable to schedule activity.');
      }
    },
  );

  // -------------------- Relational Attachments (Pure ORM) --------------------

  router.post(
    '/orm/:model/records/:id/attachments',
    writeRateGuard,
    async (req: AuthedRequest, res) => {
      const { model, id } = req.params;
      if (!validateIdParam(model) || !validateIdParam(id) || !kernel.getModelMetadata(model)) {
        return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid model or record identifier.');
      }
      const parsed = AttachmentUploadInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        return fail(
          res,
          400,
          'VALIDATION_FAILED',
          parsed.error.issues[0]?.message ?? 'Invalid attachment upload payload.',
        );
      }
      try {
        ok(
          res,
          await kernel.uploadAttachment(req.craftEnv!, model, id, {
            name: parsed.data.name,
            mimetype: parsed.data.mimetype,
            contentBase64: parsed.data.dataBase64,
          }),
          201,
        );
      } catch (err: any) {
        if (err instanceof AccessDeniedError) {
          return fail(res, 403, 'ACCESS_DENIED', err.message);
        }
        if (err?.name === 'ValidationError') {
          return fail(res, 400, 'VALIDATION_FAILED', err.message);
        }
        console.error('[api] attachment upload error:', err);
        fail(res, 500, 'INTERNAL_ERROR', 'Unable to upload attachment.');
      }
    },
  );

  router.get('/orm/:model/records/:id/attachments', async (req: AuthedRequest, res) => {
    const { model, id } = req.params;
    if (!validateIdParam(model) || !validateIdParam(id) || !kernel.getModelMetadata(model)) {
      return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid model or record identifier.');
    }
    try {
      ok(res, await kernel.listAttachments(req.craftEnv!, model, id));
    } catch (err: any) {
      if (err instanceof AccessDeniedError) {
        return fail(res, 403, 'ACCESS_DENIED', err.message);
      }
      console.error('[api] list attachments error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to list record attachments.');
    }
  });

  router.get('/attachments/:id/download', async (req: AuthedRequest, res) => {
    const { id } = req.params;
    if (!validateIdParam(id)) {
      return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid attachment identifier.');
    }
    try {
      const { attachment, contentBase64 } = await kernel.getAttachmentContent(req.craftEnv!, id);
      const buffer = Buffer.from(contentBase64, 'base64');
      res.setHeader('Content-Type', attachment.mimetype);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${encodeURIComponent(attachment.name)}"`,
      );
      res.setHeader('Content-Length', String(buffer.length));
      res.status(200).send(buffer);
    } catch (err: any) {
      if (err instanceof AccessDeniedError) {
        return fail(res, 403, 'ACCESS_DENIED', err.message);
      }
      if (err?.message?.includes('not found')) {
        return fail(res, 404, 'NOT_FOUND', err.message);
      }
      console.error('[api] download attachment error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to download attachment.');
    }
  });

  router.delete('/attachments/:id', writeRateGuard, async (req: AuthedRequest, res) => {
    const { id } = req.params;
    if (!validateIdParam(id)) {
      return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid attachment identifier.');
    }
    try {
      await kernel.deleteAttachment(req.craftEnv!, id);
      ok(res, { deleted: true });
    } catch (err: any) {
      if (err instanceof AccessDeniedError) {
        return fail(res, 403, 'ACCESS_DENIED', err.message);
      }
      console.error('[api] delete attachment error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to delete attachment.');
    }
  });

  // -------------------- Legacy-Compatible REST Model Endpoints --------------------

  router.get('/models/:model/records', async (req: AuthedRequest, res) => {
    const { model } = req.params;
    if (!validateIdParam(model) || !kernel.getModelMetadata(model)) {
      return fail(res, 404, 'MODEL_NOT_FOUND', 'Requested model is not registered.');
    }
    try {
      ok(res, await kernel.listRecords(model, req.craftEnv!));
    } catch (err) {
      if (err instanceof AccessDeniedError) {
        return fail(res, 403, 'ACCESS_DENIED', err.message);
      }
      console.error('[api] listRecords error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to query model records.');
    }
  });

  router.post('/models/:model/records', writeRateGuard, async (req: AuthedRequest, res) => {
    const { model } = req.params;
    if (!validateIdParam(model) || !kernel.getModelMetadata(model)) {
      return fail(res, 404, 'MODEL_NOT_FOUND', 'Requested model is not registered.');
    }
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return fail(res, 400, 'INVALID_BODY', 'Request body must be a JSON object.');
    }
    try {
      const result = await kernel.createRecord(
        model,
        req.body as Record<string, unknown>,
        req.craftEnv!,
      );
      if (result.errors) {
        return fail(
          res,
          400,
          'VALIDATION_FAILED',
          'Record payload failed metadata schema validation.',
          result.errors,
        );
      }
      ok(res, result.record, 201);
    } catch (err) {
      if (err instanceof AccessDeniedError) {
        return fail(res, 403, 'ACCESS_DENIED', err.message);
      }
      if (err instanceof CorpusGateBlockedError) {
        return fail(res, 422, 'CORPUS_GATE_BLOCKED', err.message, {
          auditId: err.auditRecord.id,
          verdict: err.auditRecord.verdict,
          grade: err.auditRecord.grade,
        });
      }
      console.error('[api] createRecord error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to create record.');
    }
  });

  router.patch('/models/:model/records/:id', writeRateGuard, async (req: AuthedRequest, res) => {
    const { model, id } = req.params;
    if (!validateIdParam(model) || !validateIdParam(id) || !kernel.getModelMetadata(model)) {
      return fail(res, 404, 'MODEL_NOT_FOUND', 'Requested model or record not found.');
    }
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return fail(res, 400, 'INVALID_BODY', 'Request body must be a JSON object.');
    }
    try {
      const result = await kernel.webSave(req.craftEnv!, model, {
        id,
        values: req.body as Record<string, unknown>,
      });
      if (result.errors) {
        return fail(res, 400, 'VALIDATION_FAILED', 'Validation failed.', result.errors);
      }
      ok(res, result.record);
    } catch (err) {
      if (err instanceof AccessDeniedError) {
        return fail(res, 403, 'ACCESS_DENIED', err.message);
      }
      if (err instanceof CorpusGateBlockedError) {
        return fail(res, 422, 'CORPUS_GATE_BLOCKED', err.message, {
          auditId: err.auditRecord.id,
          verdict: err.auditRecord.verdict,
          grade: err.auditRecord.grade,
        });
      }
      console.error('[api] patchRecord error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to update record.');
    }
  });

  router.delete('/models/:model/records/:id', writeRateGuard, async (req: AuthedRequest, res) => {
    const { model, id } = req.params;
    if (!validateIdParam(model) || !validateIdParam(id) || !kernel.getModelMetadata(model)) {
      return fail(res, 404, 'MODEL_NOT_FOUND', 'Requested model or record not found.');
    }
    try {
      ok(res, await kernel.unlinkOrArchive(req.craftEnv!, model, [id], 'archive'));
    } catch (err) {
      if (err instanceof AccessDeniedError) {
        return fail(res, 403, 'ACCESS_DENIED', err.message);
      }
      console.error('[api] deleteRecord error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to archive record.');
    }
  });

  router.post(
    '/models/:model/records/:id/actions/:actionName',
    writeRateGuard,
    async (req: AuthedRequest, res) => {
      const { model, id, actionName } = req.params;
      if (!validateIdParam(model) || !validateIdParam(id) || !validateIdParam(actionName)) {
        return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid route identifier.');
      }
      if (!kernel.getModelMetadata(model)) {
        return fail(res, 404, 'MODEL_NOT_FOUND', 'Requested model is not registered.');
      }
      const parsedBody = ModelActionInputSchema.safeParse(req.body ?? {});
      if (!parsedBody.success) {
        return fail(res, 400, 'INVALID_PAYLOAD', 'Action payload must be an object.');
      }
      try {
        const updated = await kernel.executeModelAction(
          model,
          actionName,
          id,
          parsedBody.data.payload,
          req.craftEnv!,
        );
        if (!updated) return fail(res, 404, 'RECORD_NOT_FOUND', 'Record not found.');
        ok(res, updated);
      } catch (err) {
        if (err instanceof AccessDeniedError) {
          return fail(res, 403, 'ACCESS_DENIED', err.message);
        }
        if (err instanceof CorpusGateBlockedError) {
          return fail(res, 422, 'CORPUS_GATE_BLOCKED', err.message, {
            auditId: err.auditRecord.id,
            verdict: err.auditRecord.verdict,
            grade: err.auditRecord.grade,
          });
        }
        const msg = err instanceof Error ? err.message : 'Unable to execute action.';
        const isClientErr = msg.includes('not declared') || msg.includes('required');
        if (!isClientErr) console.error('[api] action error:', err);
        fail(
          res,
          isClientErr ? 400 : 500,
          isClientErr ? 'ACTION_REJECTED' : 'INTERNAL_ERROR',
          isClientErr ? msg : 'Unable to execute action.',
        );
      }
    },
  );

  // -------------------- Live Gemini Agents --------------------

  router.post('/agents/:id/execute', writeRateGuard, async (req: AuthedRequest, res) => {
    const { id } = req.params;
    if (!validateIdParam(id)) {
      return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid agent identifier.');
    }
    const parsed = AgentExecuteInputSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return fail(
        res,
        400,
        'VALIDATION_FAILED',
        'Objective must be between 5 and 600 characters.',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      );
    }
    try {
      const result = await kernel.executeLiveAgentTask(
        id,
        parsed.data.objective,
        parsed.data.domainId,
        req.craftEnv!,
      );
      ok(res, result);
    } catch (err) {
      if (err instanceof AccessDeniedError) {
        return fail(res, 403, 'ACCESS_DENIED', err.message);
      }
      if (err instanceof CorpusGateBlockedError) {
        return fail(res, 422, 'CORPUS_GATE_BLOCKED', err.message, {
          auditId: err.auditRecord.id,
          verdict: err.auditRecord.verdict,
          grade: err.auditRecord.grade,
        });
      }
      if (err instanceof GeminiAgentError) {
        return fail(res, err.status, err.code, err.message);
      }
      const notFound = err instanceof Error && err.message.includes('Unknown agent');
      if (!notFound) console.error('[api] live agent execute error:', err);
      fail(
        res,
        notFound ? 404 : 500,
        notFound ? 'AGENT_NOT_FOUND' : 'INTERNAL_ERROR',
        notFound ? 'Requested AI agent does not exist.' : 'Unable to execute live AI agent.',
      );
    }
  });

  router.post('/agents/:id/apply-action', writeRateGuard, async (req: AuthedRequest, res) => {
    const { id } = req.params;
    if (!validateIdParam(id)) {
      return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid agent identifier.');
    }
    const parsed = AgentApplyActionInputSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return fail(
        res,
        400,
        'VALIDATION_FAILED',
        parsed.error.issues[0]?.message ?? 'Invalid proposed agent action payload.',
      );
    }
    try {
      const outcome = await kernel.applyAgentProposedAction(req.craftEnv!, id, parsed.data);
      ok(res, outcome);
    } catch (err) {
      if (err instanceof AccessDeniedError) {
        return fail(res, 403, 'ACCESS_DENIED', err.message);
      }
      if (err instanceof CorpusGateBlockedError) {
        return fail(res, 422, 'CORPUS_GATE_BLOCKED', err.message, {
          auditId: err.auditRecord.id,
          verdict: err.auditRecord.verdict,
          grade: err.auditRecord.grade,
        });
      }
      const msg = err instanceof Error ? err.message : 'Unable to apply agent action.';
      const isNotFound = msg.includes('Unknown') || msg.includes('not found');
      const isClientErr =
        msg.includes('not eligible') ||
        msg.includes('required') ||
        msg.includes('not declared');
      if (!isNotFound && !isClientErr) {
        console.error('[api] apply agent action error:', err);
      }
      fail(
        res,
        isNotFound ? 404 : isClientErr ? 400 : 500,
        isNotFound ? 'NOT_FOUND' : isClientErr ? 'ACTION_REJECTED' : 'INTERNAL_ERROR',
        msg,
      );
    }
  });

  // -------------------- Live Event Stream (SSE) --------------------

  router.get('/events/stream', (req: AuthedRequest, res) => {
    const companyId = req.craftEnv!.companyId;
    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const writeEvent = (ev: StreamEventDto) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(ev)}\n\n`);
      }
    };

    writeEvent({
      type: 'connected',
      timestamp: new Date().toISOString(),
      companyId,
    });

    const unsubscribe = kernel.subscribeEvents(companyId, writeEvent);
    const keepAlive = setInterval(() => {
      if (!res.writableEnded) {
        res.write(': ping\n\n');
      }
    }, 20_000);
    keepAlive.unref?.();

    req.on('close', () => {
      clearInterval(keepAlive);
      unsubscribe();
    });
  });

  // -------------------- Audit Trails (Corpus Decisions + Field Change Log) --------------------

  router.get('/audit/decisions', async (req, res) => {
    const parsed = DecisionAuditQuerySchema.safeParse({
      q: typeof req.query.q === 'string' ? req.query.q : '',
      source: typeof req.query.source === 'string' ? req.query.source : 'all',
      verdict: typeof req.query.verdict === 'string' ? req.query.verdict : 'all',
    });
    if (!parsed.success) {
      return fail(res, 400, 'INVALID_FILTER', 'Invalid decision audit filter parameters.');
    }
    try {
      ok(res, await kernel.listDecisionAudits(parsed.data));
    } catch (err) {
      console.error('[api] audit list error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to load decision audit trail.');
    }
  });

  router.get('/audit/decisions/export', async (req, res) => {
    const format = req.query.format === 'csv' ? 'csv' : 'json';
    const parsed = DecisionAuditQuerySchema.safeParse({
      q: typeof req.query.q === 'string' ? req.query.q : '',
      source: typeof req.query.source === 'string' ? req.query.source : 'all',
      verdict: typeof req.query.verdict === 'string' ? req.query.verdict : 'all',
    });
    if (!parsed.success) {
      return fail(res, 400, 'INVALID_FILTER', 'Invalid decision audit export filters.');
    }
    try {
      const rows = await kernel.listDecisionAudits(parsed.data);
      const stamp = new Date().toISOString().slice(0, 10);
      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="craft-decision-audit-${stamp}.csv"`,
        );
        return res.status(200).send(serializeDecisionAuditsCsv(rows));
      }
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="craft-decision-audit-${stamp}.json"`,
      );
      return res.status(200).send(
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            totalRecords: rows.length,
            records: rows,
          },
          null,
          2,
        ),
      );
    } catch (err) {
      console.error('[api] audit export error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to export decision audit trail.');
    }
  });

  router.get('/audit/fields', async (req: AuthedRequest, res) => {
    const parsed = FieldAuditQuerySchema.safeParse({
      q: typeof req.query.q === 'string' ? req.query.q : '',
      model: typeof req.query.model === 'string' ? req.query.model : 'all',
      method: typeof req.query.method === 'string' ? req.query.method : 'all',
    });
    if (!parsed.success) {
      return fail(res, 400, 'INVALID_FILTER', 'Invalid field audit filters.');
    }
    try {
      ok(res, await kernel.listFieldAudits(req.craftEnv!, parsed.data));
    } catch (err) {
      console.error('[api] field audit list error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to load field change log.');
    }
  });

  router.get('/audit/fields/export', async (req: AuthedRequest, res) => {
    const format = req.query.format === 'csv' ? 'csv' : 'json';
    const parsed = FieldAuditQuerySchema.safeParse({
      q: typeof req.query.q === 'string' ? req.query.q : '',
      model: typeof req.query.model === 'string' ? req.query.model : 'all',
      method: typeof req.query.method === 'string' ? req.query.method : 'all',
    });
    if (!parsed.success) {
      return fail(res, 400, 'INVALID_FILTER', 'Invalid field audit export filters.');
    }
    try {
      const rows = await kernel.listFieldAudits(req.craftEnv!, parsed.data);
      const stamp = new Date().toISOString().slice(0, 10);
      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="craft-field-audit-${stamp}.csv"`,
        );
        return res.status(200).send(serializeFieldAuditsCsv(rows));
      }
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="craft-field-audit-${stamp}.json"`,
      );
      return res.status(200).send(
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            totalRecords: rows.length,
            records: rows,
          },
          null,
          2,
        ),
      );
    } catch (err) {
      console.error('[api] field audit export error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to export field change log.');
    }
  });

  // -------------------- Administration Console (group_admin) --------------------

  const adminHandler = (
    fn: (req: AuthedRequest, res: Response) => Promise<void>,
  ) => {
    return async (req: AuthedRequest, res: Response) => {
      try {
        await fn(req, res);
      } catch (err) {
        if (err instanceof AccessDeniedError) {
          return fail(res, 403, 'ACCESS_DENIED', err.message);
        }
        const msg = err instanceof Error ? err.message : 'Admin request failed.';
        const isNotFound = msg.includes('Unknown');
        const isDuplicate = msg.includes('already exists');
        if (!isNotFound && !isDuplicate) console.error('[api] admin error:', err);
        fail(
          res,
          isNotFound ? 404 : isDuplicate ? 409 : 500,
          isNotFound ? 'NOT_FOUND' : isDuplicate ? 'CONFLICT' : 'INTERNAL_ERROR',
          msg,
        );
      }
    };
  };

  router.get(
    '/admin/users',
    adminHandler(async (req, res) => ok(res, await kernel.listUsers(req.craftEnv!))),
  );
  router.get(
    '/admin/groups',
    adminHandler(async (req, res) => ok(res, await kernel.listGroups(req.craftEnv!))),
  );
  router.post(
    '/admin/users',
    writeRateGuard,
    adminHandler(async (req, res) => {
      const parsed = AdminUserCreateInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        return fail(res, 400, 'VALIDATION_FAILED', parsed.error.issues[0]?.message ?? 'Invalid user payload.');
      }
      ok(res, await kernel.createUser(req.craftEnv!, parsed.data), 201);
    }),
  );
  router.patch(
    '/admin/users/:id',
    writeRateGuard,
    adminHandler(async (req, res) => {
      if (!validateIdParam(req.params.id)) {
        return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid user ID.');
      }
      const parsed = AdminUserUpdateInputSchema.safeParse({
        ...(req.body ?? {}),
        id: req.params.id,
      });
      if (!parsed.success) {
        return fail(res, 400, 'VALIDATION_FAILED', 'Invalid user update payload.');
      }
      ok(res, await kernel.updateUser(req.craftEnv!, parsed.data));
    }),
  );
  router.get(
    '/admin/access',
    adminHandler(async (req, res) => ok(res, await kernel.listAccessControls(req.craftEnv!))),
  );
  router.patch(
    '/admin/access/:id',
    writeRateGuard,
    adminHandler(async (req, res) => {
      if (!validateIdParam(req.params.id)) {
        return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid ACL ID.');
      }
      const parsed = AdminAccessUpdateInputSchema.safeParse({
        ...(req.body ?? {}),
        id: req.params.id,
      });
      if (!parsed.success) {
        return fail(res, 400, 'VALIDATION_FAILED', 'Invalid ACL update payload.');
      }
      ok(res, await kernel.updateAccessControl(req.craftEnv!, parsed.data));
    }),
  );
  router.get(
    '/admin/rules',
    adminHandler(async (req, res) => ok(res, await kernel.listRules(req.craftEnv!))),
  );
  router.post(
    '/admin/rules',
    writeRateGuard,
    adminHandler(async (req, res) => {
      const parsed = IrRuleCreateInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        return fail(res, 400, 'VALIDATION_FAILED', parsed.error.issues[0]?.message ?? 'Invalid rule payload.');
      }
      ok(res, await kernel.createOrUpdateRule(req.craftEnv!, parsed.data), 201);
    }),
  );
  router.patch(
    '/admin/rules/:id',
    writeRateGuard,
    adminHandler(async (req, res) => {
      if (!validateIdParam(req.params.id)) {
        return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid rule identifier.');
      }
      const parsed = IrRuleUpdateInputSchema.safeParse({ ...(req.body ?? {}), id: req.params.id });
      if (!parsed.success) {
        return fail(res, 400, 'VALIDATION_FAILED', parsed.error.issues[0]?.message ?? 'Invalid rule payload.');
      }
      ok(res, await kernel.createOrUpdateRule(req.craftEnv!, parsed.data));
    }),
  );
  router.delete(
    '/admin/rules/:id',
    writeRateGuard,
    adminHandler(async (req, res) => {
      if (!validateIdParam(req.params.id)) {
        return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid rule identifier.');
      }
      await kernel.deleteRule(req.craftEnv!, req.params.id);
      ok(res, { deleted: true });
    }),
  );
  router.get(
    '/admin/attachments',
    adminHandler(async (req, res) => ok(res, await kernel.listAllAttachments(req.craftEnv!))),
  );
  router.post(
    '/admin/users/:id/reset-password',
    writeRateGuard,
    adminHandler(async (req, res) => {
      if (!validateIdParam(req.params.id)) {
        return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid user identifier.');
      }
      ok(res, await kernel.resetUserPassword(req.craftEnv!, req.params.id, req.body?.password));
    }),
  );
  router.patch(
    '/admin/users/:id/toggle-active',
    writeRateGuard,
    adminHandler(async (req, res) => {
      if (!validateIdParam(req.params.id)) {
        return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid user identifier.');
      }
      const active = Boolean(req.body?.active ?? true);
      ok(res, await kernel.toggleUserActive(req.craftEnv!, req.params.id, active));
    }),
  );
  router.get(
    '/admin/sequences',
    adminHandler(async (req, res) => ok(res, await kernel.listSequences(req.craftEnv!))),
  );
  router.patch(
    '/admin/sequences/:id',
    writeRateGuard,
    adminHandler(async (req, res) => {
      if (!validateIdParam(req.params.id)) {
        return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid sequence ID.');
      }
      const parsed = AdminSequenceUpdateInputSchema.safeParse({
        ...(req.body ?? {}),
        id: req.params.id,
      });
      if (!parsed.success) {
        return fail(res, 400, 'VALIDATION_FAILED', 'Invalid sequence update payload.');
      }
      ok(res, await kernel.updateSequence(req.craftEnv!, parsed.data));
    }),
  );
  router.get(
    '/admin/crons',
    adminHandler(async (req, res) => ok(res, await kernel.listCrons(req.craftEnv!))),
  );
  router.post(
    '/admin/crons/:id/run',
    writeRateGuard,
    adminHandler(async (req, res) => {
      if (!validateIdParam(req.params.id)) {
        return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid cron ID.');
      }
      ok(res, await kernel.runCronJob(req.craftEnv!, req.params.id));
    }),
  );
  router.get(
    '/admin/modules',
    adminHandler(async (req, res) => ok(res, await kernel.listModules(req.craftEnv!))),
  );
  router.get(
    '/admin/ir-models',
    adminHandler(async (req, res) => ok(res, await kernel.listIrModels(req.craftEnv!))),
  );

  // -------------------- Workspaces, Providers, Notifications & Reset --------------------

  router.post('/workspaces', writeRateGuard, async (req: AuthedRequest, res) => {
    const parsed = WorkspaceCreateInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_FAILED', 'Workspace name is required.');
    }
    try {
      ok(
        res,
        await kernel.createWorkspace(parsed.data.name, parsed.data.icon, req.craftEnv!),
        201,
      );
    } catch (err) {
      console.error('[api] createWorkspace error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to create workspace.');
    }
  });

  router.post('/engineering/providers/:id/toggle', writeRateGuard, async (req: AuthedRequest, res) => {
    if (!validateIdParam(req.params.id)) {
      return fail(res, 400, 'INVALID_IDENTIFIER', 'Invalid provider identifier.');
    }
    if (!req.craftEnv!.isAdmin() && !req.craftEnv!.hasGroup('group_engineering')) {
      return fail(res, 403, 'ACCESS_DENIED', 'Only engineering architects or admins can toggle providers.');
    }
    try {
      ok(res, await kernel.toggleEngineeringProvider(req.params.id));
    } catch (err) {
      const notFound = err instanceof Error && err.message.includes('Unknown provider');
      if (!notFound) console.error('[api] toggleProvider error:', err);
      fail(
        res,
        notFound ? 404 : 500,
        notFound ? 'NOT_FOUND' : 'INTERNAL_ERROR',
        notFound ? 'Provider not found.' : 'Unable to toggle provider.',
      );
    }
  });

  router.post('/notifications/read-all', writeRateGuard, async (req: AuthedRequest, res) => {
    try {
      ok(res, await kernel.markAllNotificationsRead(req.craftEnv!.companyId));
    } catch (err) {
      console.error('[api] notifications error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to update notifications.');
    }
  });

  router.post('/system/reset', writeRateGuard, async (req: AuthedRequest, res) => {
    if (!req.craftEnv!.isAdmin()) {
      return fail(res, 403, 'ACCESS_DENIED', 'Only Administrators can reset MikroORM seed data.');
    }
    try {
      await kernel.resetDatabase();
      ok(res, await kernel.getDashboardSnapshot(req.craftEnv!));
    } catch (err) {
      console.error('[api] reset error:', err);
      fail(res, 500, 'INTERNAL_ERROR', 'Unable to reset workspace data.');
    }
  });

  // -------------------- Enterprise Governance & Divine Corpus --------------------

  router.get('/governance/overview', (_req, res) => {
    try {
      ok(res, governanceService.getEnterpriseOverview());
    } catch (err) {
      console.error('[api] governance overview error:', err);
      fail(res, 500, 'GOVERNANCE_UNAVAILABLE', 'Unable to load enterprise governance snapshot.');
    }
  });

  router.post('/governance/gates/run', writeRateGuard, async (req: AuthedRequest, res) => {
    const parsed = GateRunInputSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_FAILED', 'Gate scope must be "local" or "ci".');
    }
    try {
      const report = governanceService.runFastGate();
      await kernel.recordDecisionAudit({
        actor: req.craftEnv!.userName,
        sourceType: 'governance',
        domainId: 'governance-os',
        actionTitle: `Execute ${parsed.data.scope.toUpperCase()} Governance Gate (${report.checks.filter((c) => c.status === 'pass').length}/${report.checks.length} passed)`,
        citations: ['QUR-004-058', 'QUR-042-038', 'TAU-DEU-16-19'],
        ontologyNodes: ['ONT-AMANAH', 'ONT-SHURA', 'ONT-MUHASABAH'],
        matrixScore: report.passed ? 95.0 : 58.0,
        grade: report.passed ? 'S' : 'C',
        verdict: report.passed ? 'APPROVED' : 'REVIEW_REQUIRED',
        rationale: report.passed
          ? `All ${report.checks.length} governance checks passed in ${report.totalDurationMs}ms.`
          : 'One or more blocking governance checks failed.',
        companyId: req.craftEnv!.companyId,
      });
      ok(res, report);
    } catch (err) {
      console.error('[api] governance gate run error:', err);
      fail(res, 500, 'GATE_ERROR', 'Unable to execute governance checks.');
    }
  });

  router.get('/corpus/overview', (_req, res) => {
    try {
      ok(res, governanceService.getWorkspaceCorpusOverview());
    } catch (err) {
      console.error('[api] corpus overview error:', err);
      fail(res, 500, 'CORPUS_UNAVAILABLE', 'Unable to load Divine Corpus & Scoring Matrix.');
    }
  });

  router.get('/corpus/search', (req, res) => {
    const parsed = CorpusSearchQuerySchema.safeParse({
      q: typeof req.query.q === 'string' ? req.query.q : '',
      scripture: typeof req.query.scripture === 'string' ? req.query.scripture : 'all',
      domain: typeof req.query.domain === 'string' ? req.query.domain : 'all',
      ontology: typeof req.query.ontology === 'string' ? req.query.ontology : 'all',
    });
    if (!parsed.success) {
      return fail(res, 400, 'INVALID_FILTER', 'Invalid corpus search filter parameters.');
    }
    ok(
      res,
      searchCorpus({
        query: parsed.data.q,
        scripture: parsed.data.scripture,
        domain: parsed.data.domain,
        ontologyId: parsed.data.ontology,
      }),
    );
  });

  router.post('/corpus/evaluate', writeRateGuard, async (req: AuthedRequest, res) => {
    const parsed = WorkItemScoreInputSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return fail(
        res,
        400,
        'VALIDATION_FAILED',
        'Work item evaluation payload is invalid.',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      );
    }
    const result = evaluateWorkItem(parsed.data);
    try {
      await kernel.recordDecisionAudit({
        actor: req.craftEnv!.userName,
        sourceType: 'governance',
        domainId: parsed.data.domain,
        actionTitle: `Evaluate ${parsed.data.workType}: ${parsed.data.title}`,
        citations: parsed.data.corpusIds,
        ontologyNodes: parsed.data.ontologyIds,
        matrixScore: result.weightedScore,
        grade: result.grade,
        verdict:
          result.verdict === 'APPROVED'
            ? 'APPROVED'
            : result.verdict === 'CONDITIONAL_SHURA'
            ? 'REVIEW_REQUIRED'
            : 'BLOCKED',
        rationale: result.recommendations[0] ?? 'Evaluated against 8x5 Divine Corpus Matrix.',
        companyId: req.craftEnv!.companyId,
      });
    } catch (err) {
      console.error('[api] corpus evaluate audit log warning:', err);
    }
    ok(res, result);
  });

  router.use((_req, res) => {
    fail(res, 404, 'ROUTE_NOT_FOUND', 'Requested API endpoint does not exist.');
  });

  router.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      return fail(res, 400, 'MALFORMED_JSON', 'Request body contains malformed JSON.');
    }
    console.error('[api] unhandled router error:', err);
    fail(res, 500, 'INTERNAL_ERROR', 'Unexpected API error.');
  });

  return router;
}
