import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { administrators } from '../db/schema.ts';

const SESSION_SECRET =
  process.env['SESSION_SECRET'] || crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export interface AdminSession {
  username: string;
  displayName: string;
  role: string;
  exp: number;
}

export interface AuthRequest extends Request {
  admin?: AdminSession;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function signAdminToken(session: Omit<AdminSession, 'exp'>): string {
  const payload: AdminSession = {
    ...session,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAdminToken(token: string): AdminSession | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  try {
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AdminSession;
    if (!payload.username || !payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function authenticateAdminCredentials(
  usernameRaw: string,
  password: string,
): Promise<AdminSession | null> {
  const username = usernameRaw.trim().toLowerCase();
  if (!username || !password) return null;

  // Optional environment-variable override (always takes precedence when set)
  const envUser = (process.env['ADMIN_USERNAME'] ?? '').trim().toLowerCase();
  const envPass = process.env['ADMIN_PASSWORD'] ?? '';
  if (envUser && envPass) {
    const uMatch =
      username.length === envUser.length &&
      crypto.timingSafeEqual(Buffer.from(username), Buffer.from(envUser));
    const pA = Buffer.from(password);
    const pB = Buffer.from(envPass);
    const pMatch = pA.length === pB.length && crypto.timingSafeEqual(pA, pB);
    if (uMatch && pMatch) {
      return {
        username: envUser,
        displayName: 'Administrador Principal',
        role: 'superadmin',
        exp: Date.now() + TOKEN_TTL_MS,
      };
    }
  }

  const rows = await db
    .select()
    .from(administrators)
    .where(eq(administrators.username, username))
    .limit(1);

  if (rows.length === 0) return null;
  const admin = rows[0];
  if (!admin.passwordHash || !verifyPassword(password, admin.passwordHash)) {
    return null;
  }
  return {
    username: admin.username,
    displayName: admin.displayName || admin.username,
    role: admin.role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
}

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'No autorizado: inicia sesión como administrador.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const session = verifyAdminToken(token);
  if (!session) {
    res.status(401).json({ error: 'Sesión inválida o expirada. Vuelve a iniciar sesión.' });
    return;
  }
  req.admin = session;
  next();
};
