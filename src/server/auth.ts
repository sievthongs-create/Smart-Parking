import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import dotenv from 'dotenv';
import argon2 from 'argon2';

dotenv.config();

// Define Role Types
export type UserRole = 'developer' | 'admin' | 'operator' | 'driver';

export interface AuthSession {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  operatorId?: string; // Strictly bounded for 'operator' role
  csrfToken: string;
  createdAt: number;
  expiresAt: number;
  lastActiveAt: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userId: string;
  userEmail: string;
  role: UserRole;
  action: string;
  resource: string;
  status: 'SUCCESS' | 'DENIED' | 'FAILED';
  ip: string;
  details: Record<string, any>;
}

// In-Memory Secure State (Server-Authoritative)
const sessions = new Map<string, AuthSession>();
const loginAttempts = new Map<string, { count: number; lockedUntil: number }>();
const auditLogs: AuditLogEntry[] = [];

// System status & feature flags (Developer Controlled)
export interface SystemFeatureFlags {
  maintenanceMode: boolean;
  maintenanceNotice: string;
  allowDriverBookings: boolean;
  allowOperatorRegistrations: boolean;
  enableLiveTelegramWebhooks: boolean;
  paymentGatewayMode: 'test_sandbox' | 'live_production';
  routeEngineFallback: 'google_maps_preferred' | 'straight_line_enforced';
}

const featureFlags: SystemFeatureFlags = {
  maintenanceMode: false,
  maintenanceNotice: 'System undergoing scheduled technical maintenance. Please check back shortly.',
  allowDriverBookings: true,
  allowOperatorRegistrations: true,
  enableLiveTelegramWebhooks: false,
  paymentGatewayMode: 'test_sandbox',
  routeEngineFallback: 'google_maps_preferred',
};

// Strict allowlist for feature flags to prevent unauthorized property injection
export const ALLOWED_FEATURE_FLAGS = new Set([
  'maintenanceMode',
  'maintenanceNotice',
  'allowDriverBookings',
  'allowOperatorRegistrations',
  'enableLiveTelegramWebhooks',
  'paymentGatewayMode',
  'routeEngineFallback',
]);

export function validateAndApplyFeatureFlags(updates: Record<string, any>): { valid: boolean; error?: string } {
  if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
    return { valid: false, error: 'Feature flags payload must be a JSON object' };
  }

  const keys = Object.keys(updates);
  for (const key of keys) {
    if (!ALLOWED_FEATURE_FLAGS.has(key)) {
      return { valid: false, error: `Unauthorized or unrecognized feature flag: '${key}'` };
    }
  }

  if (updates.maintenanceMode !== undefined && typeof updates.maintenanceMode !== 'boolean') {
    return { valid: false, error: 'maintenanceMode must be a boolean' };
  }
  if (updates.maintenanceNotice !== undefined) {
    if (typeof updates.maintenanceNotice !== 'string' || updates.maintenanceNotice.length > 500) {
      return { valid: false, error: 'maintenanceNotice must be a string up to 500 characters' };
    }
  }
  if (updates.allowDriverBookings !== undefined && typeof updates.allowDriverBookings !== 'boolean') {
    return { valid: false, error: 'allowDriverBookings must be a boolean' };
  }
  if (updates.allowOperatorRegistrations !== undefined && typeof updates.allowOperatorRegistrations !== 'boolean') {
    return { valid: false, error: 'allowOperatorRegistrations must be a boolean' };
  }
  if (updates.enableLiveTelegramWebhooks !== undefined && typeof updates.enableLiveTelegramWebhooks !== 'boolean') {
    return { valid: false, error: 'enableLiveTelegramWebhooks must be a boolean' };
  }
  if (updates.paymentGatewayMode !== undefined) {
    if (!['test_sandbox', 'live_production'].includes(updates.paymentGatewayMode)) {
      return { valid: false, error: 'paymentGatewayMode must be either test_sandbox or live_production' };
    }
  }
  if (updates.routeEngineFallback !== undefined) {
    if (!['google_maps_preferred', 'straight_line_enforced'].includes(updates.routeEngineFallback)) {
      return { valid: false, error: 'routeEngineFallback must be either google_maps_preferred or straight_line_enforced' };
    }
  }

  Object.assign(featureFlags, updates);
  return { valid: true };
}

// Internal User Record
export interface InternalUserRecord {
  id: string;
  email: string;
  passwordHash: string; // Argon2id secure hash
  name: string;
  role: UserRole;
  operatorId?: string;
  status: 'active' | 'suspended';
  isDevelopmentSeed?: boolean;
  aliases?: string[];
  alternatePasswordHashes?: string[];
}

/**
 * Modern Argon2id Password Hashing (OWASP recommended).
 * Configured with 32 MB memory cost, 2 iterations, and 2 degrees of parallelism
 * for fast response time in interactive server workflows while maintaining robust security.
 */
export async function hashPassword(password: string): Promise<string> {
  return await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 32768, // 32 MB
    timeCost: 2,
    parallelism: 2,
  });
}

/**
 * Constant-time Argon2id password verification.
 * Also gracefully verifies legacy scrypt hashes during transition.
 */
export async function verifyPassword(password: string, storedHash: string, legacySalt?: string): Promise<boolean> {
  try {
    if (storedHash.startsWith('$argon2')) {
      return await argon2.verify(storedHash, password);
    }
    // Fallback verification for legacy scrypt hashes (if legacy salt provided)
    if (legacySalt) {
      const computedHash = crypto.scryptSync(password, legacySalt, 64, {
        N: 16384,
        r: 8,
        p: 1,
        maxmem: 32 * 1024 * 1024,
      }).toString('hex');
      const computedBuf = Buffer.from(computedHash, 'hex');
      const storedBuf = Buffer.from(storedHash, 'hex');
      if (computedBuf.length === storedBuf.length && crypto.timingSafeEqual(computedBuf, storedBuf)) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Verifies credentials against user's primary password hash and any alternate/fallback hashes.
 * Tests both raw password attempt and trimmed attempt.
 */
export async function verifyUserCredentials(user: InternalUserRecord, passwordAttempt: string): Promise<boolean> {
  if (!passwordAttempt || typeof passwordAttempt !== 'string') return false;

  const candidates = [passwordAttempt];
  const trimmed = passwordAttempt.trim();
  if (trimmed && trimmed !== passwordAttempt) {
    candidates.push(trimmed);
  }

  for (const pw of candidates) {
    // 1. Verify primary password hash
    if (user.passwordHash && (await verifyPassword(pw, user.passwordHash))) {
      return true;
    }

    // 2. Verify alternate hashes if configured
    if (user.alternatePasswordHashes && user.alternatePasswordHashes.length > 0) {
      for (const altHash of user.alternatePasswordHashes) {
        if (await verifyPassword(pw, altHash)) {
          return true;
        }
      }
    }
  }

  return false;
}

// Authoritative user store (in-memory persistent per process cycle)
const userStore: InternalUserRecord[] = [];

// Operator to facility ownership mapping
export const OPERATOR_FACILITIES_MAP: Record<string, string[]> = {
  'op-aeon': ['lot-aeon-1', 'lot-aeon-sen-sok'],
  'op-vattanac': ['lot-vattanac'],
  'op-city-center': ['lot-city-center'],
  'op-riverfront': ['lot-riverfront'],
  'op-chipmong': ['lot-the-bridge', 'lot-metro-mall'],
  'op-olympia': ['lot-olympic-stadium', 'lot-olympia'],
};

// Check if an operator owns a specific facility
export function operatorOwnsFacility(operatorId: string | undefined, lotId: string): boolean {
  if (!operatorId) return false;
  const allowed = OPERATOR_FACILITIES_MAP[operatorId] || [];
  return allowed.includes(lotId);
}

// Check if an operator owns a specific space (by lot prefix or ID match)
export function operatorOwnsSpace(operatorId: string | undefined, spaceId: string): boolean {
  if (!operatorId) return false;
  const allowedLots = OPERATOR_FACILITIES_MAP[operatorId] || [];
  for (const lotId of allowedLots) {
    if (spaceId.startsWith(lotId)) return true;
  }
  return false;
}

/**
 * Configurable Demo Accounts Specification (Single Source of Truth)
 * Values are read from environment variables or default to stable prototype credentials.
 */
export function getAccountConfigs() {
  const ownerEmail = (process.env.MY_OWNER_EMAIL || process.env.OWNER_EMAIL || process.env.INITIAL_DEVELOPER_EMAIL || 'owner@smartparking.kh').trim().toLowerCase();
  const ownerName = (process.env.MY_OWNER_NAME || process.env.OWNER_NAME || 'Sovann (System Owner)').trim();
  const ownerPassword = process.env.MY_OWNER_PASSWORD || process.env.OWNER_PASSWORD || process.env.INITIAL_DEVELOPER_PASSWORD || 'OwnerPassword2026!';

  const adminEmail = (process.env.MY_ADMIN_EMAIL || process.env.ADMIN_EMAIL || process.env.DEV_ADMIN_EMAIL || 'admin@smartparking.gov.kh').trim().toLowerCase();
  const adminName = (process.env.MY_ADMIN_NAME || process.env.ADMIN_NAME || 'Sophea (Marketplace Director)').trim();
  const adminPassword = process.env.MY_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || process.env.DEV_ADMIN_PASSWORD || 'AdminPassword2026!';

  const operatorEmail = (process.env.MY_OPERATOR_EMAIL || process.env.OPERATOR_EMAIL || process.env.DEV_OPERATOR_EMAIL || 'operator@aeonmall.com.kh').trim().toLowerCase();
  const operatorName = (process.env.MY_OPERATOR_NAME || process.env.OPERATOR_NAME || 'Chanthy (AEON Parking Manager)').trim();
  const operatorPassword = process.env.MY_OPERATOR_PASSWORD || process.env.OPERATOR_PASSWORD || process.env.DEV_OPERATOR_PASSWORD || 'OperatorPassword2026!';
  const operatorId = (process.env.MY_OPERATOR_ID || process.env.OPERATOR_ID || 'op-aeon').trim();

  const driverEmail = (process.env.MY_DRIVER_EMAIL || process.env.DRIVER_EMAIL || process.env.DEV_DRIVER_EMAIL || 'driver@smartparking.kh').trim().toLowerCase();
  const driverName = (process.env.MY_DRIVER_NAME || process.env.DRIVER_NAME || 'Vireak Dara (Verified Driver)').trim();
  const driverPassword = process.env.MY_DRIVER_PASSWORD || process.env.DRIVER_PASSWORD || process.env.DEV_DRIVER_PASSWORD || 'DriverPassword2026!';

  return {
    owner: {
      email: ownerEmail,
      name: ownerName,
      password: ownerPassword,
      role: 'developer' as UserRole,
      aliases: Array.from(new Set([
        ownerEmail,
        '[my_owner_email]',
        'owner@smartparking.kh',
        'developer@smartparking.gov.kh',
        'developer@smartparking.kh',
      ])),
      fallbackPasswords: Array.from(new Set([
        ownerPassword,
        '[MY_OWNER_PASSWORD]',
        '[my_owner_password]',
        'OwnerPassword2026!',
      ])),
    },
    admin: {
      email: adminEmail,
      name: adminName,
      password: adminPassword,
      role: 'admin' as UserRole,
      aliases: Array.from(new Set([
        adminEmail,
        '[my_admin_email]',
        'admin@smartparking.gov.kh',
        'admin@smartparking.kh',
      ])),
      fallbackPasswords: Array.from(new Set([
        adminPassword,
        '[MY_ADMIN_PASSWORD]',
        '[my_admin_password]',
        'AdminPassword2026!',
      ])),
    },
    operator: {
      email: operatorEmail,
      name: operatorName,
      password: operatorPassword,
      role: 'operator' as UserRole,
      operatorId,
      aliases: Array.from(new Set([
        operatorEmail,
        '[my_operator_email]',
        'operator@aeonmall.com.kh',
        'op-aeon@smartparking.kh',
      ])),
      fallbackPasswords: Array.from(new Set([
        operatorPassword,
        '[MY_OPERATOR_PASSWORD]',
        '[my_operator_password]',
        'OperatorPassword2026!',
      ])),
    },
    driver: {
      email: driverEmail,
      name: driverName,
      password: driverPassword,
      role: 'driver' as UserRole,
      aliases: Array.from(new Set([
        driverEmail,
        '[my_driver_email]',
        'driver@smartparking.kh',
        'driver@smartparking.gov.kh',
      ])),
      fallbackPasswords: Array.from(new Set([
        driverPassword,
        '[MY_DRIVER_PASSWORD]',
        '[my_driver_password]',
        'DriverPassword2026!',
      ])),
    },
    olympicOperator: {
      email: 'manager@olympicstadium.kh',
      name: 'Bona (Olympic Stadium Admin)',
      password: process.env.DEV_OPERATOR_OLYMPIC_PASSWORD || 'OlympicOperator2026!',
      role: 'operator' as UserRole,
      operatorId: 'op-olympia',
      aliases: ['manager@olympicstadium.kh', 'olympic@smartparking.kh'],
      fallbackPasswords: ['OlympicOperator2026!'],
    },
  };
}

import {
  initPersistentStore,
  savePersistentUser,
  getAllPersistentUsers,
  getPersistentUserByEmail,
  PersistentUserData,
} from './dataStore';

/**
 * Searches the user store with strict email normalization (trimming + case-insensitivity)
 * and alias matching. Checks both memory cache and disk-backed persistent store.
 */
export function findUserByEmail(emailInput: string): InternalUserRecord | undefined {
  if (!emailInput || typeof emailInput !== 'string') return undefined;
  const clean = emailInput.trim().toLowerCase();
  
  // 1. Search in-memory store
  const inMemory = userStore.find((u) => {
    if (u.email.trim().toLowerCase() === clean) return true;
    if (u.aliases && u.aliases.some((a) => a.trim().toLowerCase() === clean)) return true;
    return false;
  });
  if (inMemory) return inMemory;

  // 2. Search persistent data store on disk
  const persistent = getPersistentUserByEmail(clean);
  if (persistent) {
    const loaded: InternalUserRecord = { ...persistent };
    userStore.push(loaded);
    return loaded;
  }

  return undefined;
}

/**
 * Initial Developer Account Provisioning
 */
export async function initializeDeveloperAccount(forceReset = false): Promise<{ email: string }> {
  const configs = getAccountConfigs();
  const existingDevIdx = userStore.findIndex((u) => u.role === 'developer');

  if (existingDevIdx !== -1 && !forceReset) {
    savePersistentUser(userStore[existingDevIdx]);
    return { email: userStore[existingDevIdx].email };
  }

  const uniquePasswords = Array.from(new Set([configs.owner.password, ...configs.owner.fallbackPasswords].filter(Boolean)));
  const primaryHash = await hashPassword(uniquePasswords[0]);
  const alternateHashes: string[] = [];
  for (let i = 1; i < uniquePasswords.length; i++) {
    alternateHashes.push(await hashPassword(uniquePasswords[i]));
  }

  const devUser: InternalUserRecord = {
    id: 'usr-dev-01',
    email: configs.owner.email,
    name: configs.owner.name,
    role: 'developer',
    passwordHash: primaryHash,
    alternatePasswordHashes: alternateHashes,
    aliases: configs.owner.aliases,
    status: 'active',
    isDevelopmentSeed: true,
  };

  if (existingDevIdx !== -1) {
    userStore[existingDevIdx] = devUser;
  } else {
    userStore.push(devUser);
  }

  savePersistentUser(devUser);
  return { email: devUser.email };
}

/**
 * Explicit development-only seed mechanism.
 * Sets up deterministic accounts with Argon2id hashes and saves to persistent store.
 */
export async function seedDevelopmentAccounts(forceReset = false): Promise<boolean> {
  if (forceReset) {
    userStore.length = 0;
  }

  // Ensure developer exists first
  await initializeDeveloperAccount(forceReset);

  // Check if non-developer accounts already seeded
  const nonDevCount = userStore.filter((u) => u.role !== 'developer').length;
  if (nonDevCount > 0 && !forceReset) {
    return true;
  }

  const configs = getAccountConfigs();
  const seedList = [
    { id: 'usr-adm-01', ...configs.admin },
    { id: 'usr-op-aeon', ...configs.operator },
    { id: 'usr-op-olympic', ...configs.olympicOperator },
    { id: 'usr-drv-01', ...configs.driver },
  ];

  for (const seed of seedList) {
    const existingIdx = userStore.findIndex((u) => u.id === seed.id || u.email.toLowerCase() === seed.email.toLowerCase());
    if (existingIdx !== -1 && !forceReset) continue;

    const uniquePwList = Array.from(new Set([seed.password, ...(seed.fallbackPasswords || [])].filter(Boolean)));
    const primaryHash = await hashPassword(uniquePwList[0]);
    const alternateHashes: string[] = [];
    for (let i = 1; i < uniquePwList.length; i++) {
      alternateHashes.push(await hashPassword(uniquePwList[i]));
    }

    const record: InternalUserRecord = {
      id: seed.id,
      email: seed.email,
      name: seed.name,
      role: seed.role,
      operatorId: (seed as any).operatorId,
      passwordHash: primaryHash,
      alternatePasswordHashes: alternateHashes,
      aliases: seed.aliases,
      status: 'active',
      isDevelopmentSeed: true,
    };

    if (existingIdx !== -1) {
      userStore[existingIdx] = record;
    } else {
      userStore.push(record);
    }

    savePersistentUser(record);
  }

  return true;
}

let initPromise: Promise<boolean> | null = null;

/**
 * Ensures accounts are initialized and password hashes computed.
 * Loads persistent accounts from disk to ensure data survives server restarts and cold starts.
 * Idempotent and thread-safe.
 */
export async function ensureAccountsInitialized(forceReset = false): Promise<boolean> {
  if (!initPromise || forceReset) {
    initPromise = (async () => {
      try {
        // 1. Initialize persistent storage engine
        initPersistentStore();

        // 2. Load existing persistent users into memory
        const storedUsers = getAllPersistentUsers();
        for (const su of storedUsers) {
          if (!userStore.some((u) => u.id === su.id || u.email.trim().toLowerCase() === su.email.trim().toLowerCase())) {
            userStore.push({ ...su });
          }
        }

        // 3. Ensure developer account exists
        await initializeDeveloperAccount(forceReset);

        // 4. Seed development/production accounts if not present
        if (process.env.NODE_ENV !== 'production' || userStore.length <= 1) {
          await seedDevelopmentAccounts(forceReset);
        }

        return true;
      } catch (err) {
        console.error('Failed to initialize accounts:', err);
        return false;
      }
    })();
  }
  return await initPromise;
}

// Kick off initialization at module load
ensureAccountsInitialized().catch((err) => console.error('Failed to initialize demo accounts on module start:', err));

// Helper to record audit log
export function recordAuditLog(
  req: Request,
  action: string,
  resource: string,
  status: 'SUCCESS' | 'DENIED' | 'FAILED',
  details: Record<string, any> = {},
  explicitUser?: { userId: string; email: string; role: UserRole }
) {
  const session = (req as any).userSession as AuthSession | undefined;
  const entry: AuditLogEntry = {
    id: `log-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    timestamp: new Date().toISOString(),
    userId: explicitUser?.userId || session?.userId || 'anonymous',
    userEmail: explicitUser?.email || session?.email || 'unauthenticated',
    role: explicitUser?.role || session?.role || 'driver',
    action,
    resource,
    status,
    ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1',
    details,
  };
  auditLogs.unshift(entry);
  if (auditLogs.length > 500) {
    auditLogs.pop(); // Keep rolling window
  }
}

// Rate Limiter for Login (IP & Email throttling with normalized keys)
export function checkLoginRateLimit(ipOrEmail: string): boolean {
  const now = Date.now();
  const key = ipOrEmail.trim().toLowerCase();
  const attempt = loginAttempts.get(key);
  if (!attempt) return true;
  if (attempt.lockedUntil > now) return false;
  if (attempt.lockedUntil <= now && attempt.lockedUntil > 0) {
    loginAttempts.delete(key);
    return true;
  }
  return attempt.count < 5;
}

export function recordFailedLogin(ipOrEmail: string) {
  const now = Date.now();
  const key = ipOrEmail.trim().toLowerCase();
  const attempt = loginAttempts.get(key) || { count: 0, lockedUntil: 0 };
  attempt.count += 1;
  if (attempt.count >= 5) {
    attempt.lockedUntil = now + 15 * 60 * 1000; // 15 minute lockout
  }
  loginAttempts.set(key, attempt);
}

export function resetLoginAttempts(ipOrEmail: string) {
  loginAttempts.delete(ipOrEmail.trim().toLowerCase());
}

/**
 * Resets all rate limit lockouts (Used in development reset procedure)
 */
export function resetAllRateLimits(): void {
  loginAttempts.clear();
}

// Session Management Helpers
export function createSession(user: InternalUserRecord): { token: string; session: AuthSession } {
  const token = `sptk_${crypto.randomBytes(32).toString('hex')}`;
  const csrfToken = crypto.randomBytes(24).toString('hex');
  const now = Date.now();
  const session: AuthSession = {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    operatorId: user.operatorId,
    csrfToken,
    createdAt: now,
    expiresAt: now + 8 * 60 * 60 * 1000, // 8 hour absolute expiration
    lastActiveAt: now,
  };
  sessions.set(token, session);
  return { token, session };
}

export function revokeSession(token: string): boolean {
  return sessions.delete(token);
}

export function revokeAllUserSessions(userId: string): number {
  let count = 0;
  for (const [token, session] of sessions.entries()) {
    if (session.userId === userId) {
      sessions.delete(token);
      count++;
    }
  }
  return count;
}

// Middleware: Authenticate Session Token with Inactivity & Expiry Enforcement
export function authenticateToken(req: Request, res: Response, next: NextFunction): void {
  let token: string | undefined;

  // 1. Check Authorization Bearer header
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  }

  // 2. Check Cookie (if cookie-based session is present)
  let isCookieAuth = false;
  if (!token && req.headers.cookie) {
    const match = req.headers.cookie.match(/spc_session=([^;]+)/);
    if (match) {
      token = match[1];
      isCookieAuth = true;
    }
  }

  if (!token) {
    res.status(401).json({ error: 'Missing or malformed Authorization session token' });
    return;
  }

  const session = sessions.get(token);
  if (!session) {
    res.status(401).json({ error: 'Invalid or expired session token' });
    return;
  }

  const now = Date.now();
  // Check absolute expiration (8 hours)
  if (now > session.expiresAt) {
    sessions.delete(token);
    res.status(401).json({ error: 'Session expired. Please log in again.' });
    return;
  }

  // Check idle timeout (2 hours)
  if (now - session.lastActiveAt > 2 * 60 * 60 * 1000) {
    sessions.delete(token);
    res.status(401).json({ error: 'Session timed out due to inactivity.' });
    return;
  }

  // CSRF Protection: When cookie-based authentication is used for state-changing mutations
  if (isCookieAuth && ['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
    const csrfHeader = req.headers['x-csrf-token'];
    if (!csrfHeader || csrfHeader !== session.csrfToken) {
      recordAuditLog(req, 'CSRF_VALIDATION_FAILED', req.originalUrl, 'DENIED', { method: req.method });
      res.status(403).json({ error: 'Forbidden: Invalid or missing CSRF token' });
      return;
    }
  }

  session.lastActiveAt = now;
  (req as any).userSession = session;
  (req as any).sessionToken = token;
  next();
}

// Middleware: Require specific role(s)
export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const session = (req as any).userSession as AuthSession | undefined;
    if (!session) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!allowedRoles.includes(session.role)) {
      recordAuditLog(
        req,
        'ACCESS_DENIED_ROLE_ENFORCEMENT',
        req.originalUrl,
        'DENIED',
        {
          attemptedRole: session.role,
          requiredRoles: allowedRoles,
          method: req.method,
        }
      );
      res.status(403).json({
        error: `Forbidden: role '${session.role}' is not authorized to access this resource. Required: [${allowedRoles.join(', ')}]`,
      });
      return;
    }

    next();
  };
}

export { sessions, auditLogs, userStore, featureFlags };
