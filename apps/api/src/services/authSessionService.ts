import crypto from 'node:crypto';
import type { EntityManager } from '@mikro-orm/core';
import type {
  AuthSessionDto,
  AuthStatusDto,
  DemoAccountDto,
  ResUserDto,
} from '@craft/contract';
import {
  CraftEnv,
  hashPassword,
  OrganizationSchema,
  ResUserRecord,
  ResUserSchema,
  verifyPassword,
} from '@craft/addon-base';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function getSessionSecret(): string {
  const configured = (process.env.CRAFT_SESSION_SECRET ?? '').trim();
  return configured.length >= 16 ? configured : EPHEMERAL_FALLBACK_SECRET;
}

export function isDemoModeEnabled(): boolean {
  const raw = (process.env.CRAFT_IS_DEMO ?? process.env.IS_DEMO ?? 'true')
    .trim()
    .toLowerCase();
  return !['false', '0', 'no', 'off'].includes(raw);
}

function constantTimeSecretEqual(candidate: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function roleLabelForGroups(groupXmlIds: string[]): string {
  if (groupXmlIds.includes('group_admin')) return 'Executive Admin (Full Access)';
  if (groupXmlIds.includes('group_finance')) return 'Financial OS Controller';
  if (groupXmlIds.includes('group_operations')) return 'Operations & Workflow';
  if (groupXmlIds.includes('group_engineering')) return 'Engineering & AI';
  return 'Executive Observer (Read-Only)';
}

export class AuthError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export function parseJsonList(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function toResUserDto(user: ResUserRecord): ResUserDto {
  return {
    id: user.id,
    login: user.login,
    name: user.name,
    email: user.email,
    companyId: user.companyId,
    allowedCompanyIds: parseJsonList(user.allowedCompanyIdsJson),
    groupIds: parseJsonList(user.groupIdsJson),
    groupXmlIds: parseJsonList(user.groupXmlIdsJson),
    loginEnabled: user.loginEnabled,
    active: user.active,
    lastLoginAt: user.lastLoginAt ?? undefined,
  };
}

export function buildEnvForUser(
  user: ResUserRecord,
  requestedCompanyId?: string,
): CraftEnv {
  const allowed = parseJsonList(user.allowedCompanyIdsJson);
  const groups = parseJsonList(user.groupXmlIdsJson);
  const isAdmin = groups.includes('group_admin');
  const activeCompany = requestedCompanyId?.trim() || user.companyId;

  if (!isAdmin && !allowed.includes(activeCompany)) {
    throw new AuthError(
      403,
      'COMPANY_ACCESS_DENIED',
      `User "${user.login}" does not have access to company "${activeCompany}".`,
    );
  }

  return new CraftEnv({
    uid: user.id,
    userLogin: user.login,
    userName: user.name,
    companyId: activeCompany,
    allowedCompanyIds: isAdmin
      ? Array.from(new Set([...allowed, 'rocksoul-dx', 'novalabs', 'hyperion-ops']))
      : allowed,
    groupXmlIds: groups,
    su: isAdmin,
  });
}

export class AuthSessionService {
  private readonly revokedJtis = new Set<string>();

  private signToken(payload: { uid: string; jti: string; exp: number }): string {
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encoded)
      .digest('base64url');
    return `${encoded}.${sig}`;
  }

  private verifyTokenString(token: string): { uid: string; jti: string; exp: number } {
    const parts = token.split('.');
    if (parts.length !== 2) {
      throw new AuthError(401, 'INVALID_TOKEN', 'Malformed session token.');
    }
    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new AuthError(401, 'INVALID_TOKEN', 'Session signature verification failed.');
    }
    let decoded: { uid: string; jti: string; exp: number };
    try {
      decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    } catch {
      throw new AuthError(401, 'INVALID_TOKEN', 'Invalid session payload.');
    }
    if (!decoded.uid || !decoded.jti || typeof decoded.exp !== 'number') {
      throw new AuthError(401, 'INVALID_TOKEN', 'Incomplete session claims.');
    }
    if (decoded.exp <= Date.now()) {
      throw new AuthError(401, 'TOKEN_EXPIRED', 'Session has expired. Please sign in again.');
    }
    if (this.revokedJtis.has(decoded.jti)) {
      throw new AuthError(401, 'TOKEN_REVOKED', 'Session has been signed out.');
    }
    return decoded;
  }

  async isAdminClaimed(em: EntityManager): Promise<boolean> {
    const users = await em.find(ResUserSchema, { active: true, loginEnabled: true });
    return users.some((u) => {
      const groups = parseJsonList(u.groupXmlIdsJson);
      return groups.includes('group_admin') && u.passwordHash.startsWith('scrypt$');
    });
  }

  private async listDemoAccounts(em: EntityManager): Promise<DemoAccountDto[]> {
    const users = await em.find(ResUserSchema, { active: true });
    const accounts: DemoAccountDto[] = users.map((u) => {
      const groupXmlIds = parseJsonList(u.groupXmlIdsJson);
      return {
        id: u.id,
        login: u.login,
        name: u.name,
        roleLabel: roleLabelForGroups(groupXmlIds),
        groupXmlIds,
      };
    });
    if (!accounts.some((a) => a.groupXmlIds.includes('group_admin'))) {
      accounts.unshift({
        id: 'user-admin',
        login: 'admin@rocksoul.io',
        name: 'Executive Admin',
        roleLabel: roleLabelForGroups(['group_admin']),
        groupXmlIds: ['group_admin'],
      });
    } else {
      accounts.sort((a, b) => {
        const aAdmin = a.groupXmlIds.includes('group_admin') ? 0 : 1;
        const bAdmin = b.groupXmlIds.includes('group_admin') ? 0 : 1;
        return aAdmin - bAdmin;
      });
    }
    return accounts;
  }

  async getStatus(
    em: EntityManager,
    bearerToken?: string,
    requestedCompanyId?: string,
  ): Promise<AuthStatusDto> {
    const claimed = await this.isAdminClaimed(em);
    const activeUsers = await em.find(ResUserSchema, { active: true, loginEnabled: true });
    const hasConfiguredUsers =
      activeUsers.some((u) => u.passwordHash.startsWith('scrypt$')) ||
      (process.env.CRAFT_ADMIN_PASSCODE ?? '').trim().length >= 6;
    const envPasscodeConfigured = (process.env.CRAFT_ADMIN_PASSCODE ?? '').trim().length >= 6;
    const demoMode = isDemoModeEnabled();
    const demoAccounts = demoMode ? await this.listDemoAccounts(em) : undefined;

    if (bearerToken) {
      try {
        const { user, env } = await this.authenticateBearer(
          em,
          bearerToken,
          requestedCompanyId,
        );
        return {
          adminClaimed: claimed,
          hasConfiguredUsers,
          envPasscodeConfigured,
          requiresSetup: !claimed && !envPasscodeConfigured,
          demoMode,
          ...(demoAccounts ? { demoAccounts } : {}),
          authenticated: true,
          user: toResUserDto(user),
          env: env.toDto(),
        };
      } catch {
        // Fall through as unauthenticated
      }
    }

    return {
      adminClaimed: claimed,
      hasConfiguredUsers,
      envPasscodeConfigured,
      requiresSetup: !claimed && !envPasscodeConfigured,
      demoMode,
      ...(demoAccounts ? { demoAccounts } : {}),
      authenticated: false,
    };
  }

  async claimInitialAdmin(
    em: EntityManager,
    input: { login: string; name: string; password: string; companyId?: string },
  ): Promise<AuthSessionDto> {
    const claimed = await this.isAdminClaimed(em);
    if (claimed) {
      throw new AuthError(
        409,
        'ADMIN_ALREADY_CLAIMED',
        'Administrator account has already been configured. Please sign in.',
      );
    }

    const orgs = await em.find(OrganizationSchema, {});
    const validCompanyIds =
      orgs.length > 0
        ? orgs.map((o) => o.id)
        : ['rocksoul-dx', 'novalabs', 'hyperion-ops'];
    const targetCompanyId = (input.companyId ?? 'rocksoul-dx').trim();
    if (!validCompanyIds.includes(targetCompanyId)) {
      throw new AuthError(
        400,
        'INVALID_COMPANY_ID',
        `Selected primary company "${targetCompanyId}" does not exist.`,
      );
    }

    const normalizedLogin = input.login.trim().toLowerCase();
    const existing = await em.findOne(ResUserSchema, { login: normalizedLogin });
    const nowIso = new Date().toISOString();
    const passwordHash = hashPassword(input.password);

    let adminUser: ResUserRecord;
    if (existing) {
      existing.name = input.name.trim();
      existing.email = normalizedLogin;
      existing.passwordHash = passwordHash;
      existing.loginEnabled = true;
      existing.active = true;
      existing.companyId = targetCompanyId;
      existing.groupIdsJson = JSON.stringify(['grp-admin']);
      existing.groupXmlIdsJson = JSON.stringify(['group_admin']);
      existing.allowedCompanyIdsJson = JSON.stringify(
        Array.from(new Set([targetCompanyId, ...validCompanyIds])),
      );
      existing.lastLoginAt = nowIso;
      existing.writeDate = nowIso;
      adminUser = existing;
    } else {
      adminUser = em.create(ResUserSchema, {
        id: 'user-admin',
        login: normalizedLogin,
        name: input.name.trim(),
        email: normalizedLogin,
        passwordHash,
        loginEnabled: true,
        companyId: targetCompanyId,
        allowedCompanyIdsJson: JSON.stringify(
          Array.from(new Set([targetCompanyId, ...validCompanyIds])),
        ),
        groupIdsJson: JSON.stringify(['grp-admin']),
        groupXmlIdsJson: JSON.stringify(['group_admin']),
        active: true,
        lastLoginAt: nowIso,
        createDate: nowIso,
        writeDate: nowIso,
      });
      em.persist(adminUser);
    }
    await em.flush();

    return this.issueSessionForUser(adminUser, targetCompanyId);
  }

  async demoLogin(
    em: EntityManager,
    input: { login?: string; companyId?: string },
  ): Promise<AuthSessionDto> {
    if (!isDemoModeEnabled()) {
      throw new AuthError(
        403,
        'DEMO_MODE_DISABLED',
        'Demo sign-in is disabled (CRAFT_IS_DEMO=false). Please sign in with your password.',
      );
    }

    const normalizedLogin = (input.login ?? 'admin@rocksoul.io').trim().toLowerCase();
    let user = await em.findOne(ResUserSchema, { login: normalizedLogin });
    const nowIso = new Date().toISOString();

    if (!user && normalizedLogin === 'admin@rocksoul.io') {
      user = em.create(ResUserSchema, {
        id: 'user-admin',
        login: 'admin@rocksoul.io',
        name: 'Executive Admin',
        email: 'admin@rocksoul.io',
        passwordHash: '',
        loginEnabled: true,
        companyId: 'rocksoul-dx',
        allowedCompanyIdsJson: JSON.stringify(['rocksoul-dx', 'novalabs', 'hyperion-ops']),
        groupIdsJson: JSON.stringify(['grp-admin']),
        groupXmlIdsJson: JSON.stringify(['group_admin']),
        active: true,
        lastLoginAt: nowIso,
        createDate: nowIso,
        writeDate: nowIso,
      });
      em.persist(user);
    }

    if (!user || !user.active) {
      throw new AuthError(404, 'DEMO_USER_NOT_FOUND', 'Requested demo account was not found.');
    }

    user.loginEnabled = true;
    user.lastLoginAt = nowIso;
    user.writeDate = nowIso;
    await em.flush();

    return this.issueSessionForUser(user, input.companyId);
  }

  async loginWithPassword(
    em: EntityManager,
    input: { login: string; password: string; companyId?: string },
  ): Promise<AuthSessionDto> {
    const normalizedLogin = input.login.trim().toLowerCase();
    const envAdminPass = (process.env.CRAFT_ADMIN_PASSCODE ?? '').trim();
    let user = await em.findOne(ResUserSchema, { login: normalizedLogin });
    const isAdminAccount =
      normalizedLogin === 'admin@rocksoul.io' ||
      (user ? parseJsonList(user.groupXmlIdsJson).includes('group_admin') : false);

    const envOverrideMatched =
      envAdminPass.length >= 6 &&
      isAdminAccount &&
      constantTimeSecretEqual(input.password, envAdminPass);

    if (envOverrideMatched) {
      const nowIso = new Date().toISOString();
      if (!user) {
        user = em.create(ResUserSchema, {
          id: 'user-admin',
          login: normalizedLogin,
          name: 'Executive Admin',
          email: normalizedLogin,
          passwordHash: hashPassword(envAdminPass),
          loginEnabled: true,
          companyId: 'rocksoul-dx',
          allowedCompanyIdsJson: JSON.stringify(['rocksoul-dx', 'novalabs', 'hyperion-ops']),
          groupIdsJson: JSON.stringify(['grp-admin']),
          groupXmlIdsJson: JSON.stringify(['group_admin']),
          active: true,
          lastLoginAt: nowIso,
          createDate: nowIso,
          writeDate: nowIso,
        });
        em.persist(user);
      } else if (!user.active) {
        throw new AuthError(401, 'INVALID_CREDENTIALS', 'Account is disabled.');
      } else {
        user.lastLoginAt = nowIso;
        user.writeDate = nowIso;
      }
      await em.flush();
      return this.issueSessionForUser(user, input.companyId);
    }

    if (
      !user ||
      !user.active ||
      !user.loginEnabled ||
      !verifyPassword(input.password, user.passwordHash)
    ) {
      throw new AuthError(
        401,
        'INVALID_CREDENTIALS',
        'Invalid login credentials or account is not activated.',
      );
    }

    user.lastLoginAt = new Date().toISOString();
    user.writeDate = user.lastLoginAt;
    await em.flush();

    return this.issueSessionForUser(user, input.companyId);
  }

  async authenticateBearer(
    em: EntityManager,
    authHeaderOrToken: string,
    requestedCompanyId?: string,
  ): Promise<{ user: ResUserRecord; env: CraftEnv }> {
    const rawToken = authHeaderOrToken.startsWith('Bearer ')
      ? authHeaderOrToken.slice(7).trim()
      : authHeaderOrToken.trim();
    if (!rawToken) {
      throw new AuthError(401, 'AUTH_REQUIRED', 'Authentication Bearer token is required.');
    }

    const claims = this.verifyTokenString(rawToken);
    const user = await em.findOne(ResUserSchema, { id: claims.uid });
    if (!user || !user.active || !user.loginEnabled) {
      throw new AuthError(401, 'USER_INACTIVE', 'Account is inactive or disabled.');
    }
    if (!isDemoModeEnabled() && !user.passwordHash.startsWith('scrypt$')) {
      throw new AuthError(
        401,
        'PASSWORD_REQUIRED',
        'Demo mode is disabled; account requires a configured password.',
      );
    }
    const env = buildEnvForUser(user, requestedCompanyId);
    return { user, env };
  }

  logout(authHeaderOrToken?: string): void {
    if (!authHeaderOrToken) return;
    const rawToken = authHeaderOrToken.startsWith('Bearer ')
      ? authHeaderOrToken.slice(7).trim()
      : authHeaderOrToken.trim();
    if (!rawToken) return;
    try {
      const claims = this.verifyTokenString(rawToken);
      this.revokedJtis.add(claims.jti);
    } catch {
      // Ignore already-invalid tokens on signout
    }
  }

  issueSessionForUser(
    user: ResUserRecord,
    requestedCompanyId?: string,
  ): AuthSessionDto {
    const env = buildEnvForUser(user, requestedCompanyId);
    const exp = Date.now() + SESSION_TTL_MS;
    const token = this.signToken({
      uid: user.id,
      jti: crypto.randomUUID(),
      exp,
    });
    return {
      token,
      expiresAt: new Date(exp).toISOString(),
      user: toResUserDto(user),
      env: env.toDto(),
    };
  }
}

export const AUTH_COOKIE_NAME = 'craft_session';

export function parseCookies(header?: string): Record<string, string> {
  if (!header) return {};
  const cookies: Record<string, string> = {};
  for (const pair of header.split(';')) {
    const idx = pair.indexOf('=');
    if (idx < 0) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
}

export function formatCookie(
  name: string,
  value: string,
  options: {
    httpOnly?: boolean;
    secure?: boolean;
    sameSite?: 'lax' | 'strict' | 'none';
    path?: string;
    maxAge?: number;
    partitioned?: boolean;
  } = {},
): string {
  const parts = [`${encodeURIComponent(name)}=${encodeURIComponent(value)}`];
  parts.push(`Path=${options.path ?? '/'}`);
  if (options.maxAge !== undefined) parts.push(`Max-Age=${Math.floor(options.maxAge / 1000)}`);
  if (options.httpOnly) parts.push('HttpOnly');
  if (options.secure) parts.push('Secure');
  if (options.sameSite) parts.push(`SameSite=${options.sameSite.charAt(0).toUpperCase() + options.sameSite.slice(1)}`);
  if (options.partitioned) parts.push('Partitioned');
  return parts.join('; ');
}

export function setAuthCookie(res: any, token: string, isSecure: boolean): void {
  const cookieStr = formatCookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isSecure,
    sameSite: isSecure ? 'none' : 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS,
    partitioned: isSecure,
  });
  res.append('Set-Cookie', cookieStr);
}

export function clearAuthCookie(res: any, isSecure: boolean): void {
  const cookieStr = formatCookie(AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    secure: isSecure,
    sameSite: isSecure ? 'none' : 'lax',
    path: '/',
    maxAge: 0,
    partitioned: isSecure,
  });
  res.append('Set-Cookie', cookieStr);
}

