import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env['SESSION_SECRET']?.trim() || EPHEMERAL_FALLBACK_SECRET;
}

export interface AuthenticatedUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  authProvider: 'google' | 'email';
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
}

interface LocalTokenPayload {
  sub: string;
  email: string;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function signLocalSessionToken(uid: string, email: string): string {
  const payload: LocalTokenPayload = {
    sub: uid,
    email,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
  return `fnd.${encodedPayload}.${sig}`;
}

export function verifyLocalSessionToken(token: string): LocalTokenPayload | null {
  if (!token.startsWith('fnd.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encodedPayload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as LocalTokenPayload;
    if (!parsed.sub || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function resolveBearerUser(authHeader: string | undefined): Promise<AuthenticatedUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  // 1. Check signed email/password session token first if prefixed with fnd.
  if (token.startsWith('fnd.')) {
    const payload = verifyLocalSessionToken(token);
    if (!payload) return null;
    const rows = await db.select().from(users).where(eq(users.uid, payload.sub)).limit(1);
    const found = rows[0];
    if (!found) return null;
    return {
      id: found.id,
      uid: found.uid,
      email: found.email,
      fullName: found.fullName,
      phone: found.phone ?? null,
      avatarUrl: found.avatarUrl,
      authProvider: found.authProvider === 'google' ? 'google' : 'email',
    };
  }

  // 2. Otherwise cryptographically verify Firebase ID Token via firebase-admin
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email ?? `${decoded.uid}@firebase.local`).toLowerCase();
    const fullName = decoded.name || email.split('@')[0] || 'FINDORA Investigator';
    const avatarUrl = decoded.picture ?? null;

    // Atomic upsert synced with PostgreSQL users table
    const existingByEmail = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existingByEmail[0] && existingByEmail[0].uid !== decoded.uid) {
      const updated = await db
        .update(users)
        .set({
          uid: decoded.uid,
          fullName: existingByEmail[0].fullName || fullName,
          avatarUrl: avatarUrl ?? existingByEmail[0].avatarUrl,
          authProvider: 'google',
        })
        .where(eq(users.id, existingByEmail[0].id))
        .returning();
      const u = updated[0];
      return {
        id: u.id,
        uid: u.uid,
        email: u.email,
        fullName: u.fullName,
        phone: u.phone ?? null,
        avatarUrl: u.avatarUrl,
        authProvider: 'google',
      };
    }

    const upserted = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email,
        fullName,
        avatarUrl,
        authProvider: 'google',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          fullName,
          avatarUrl,
          authProvider: 'google',
        },
      })
      .returning();

    const u = upserted[0];
    return {
      id: u.id,
      uid: u.uid,
      email: u.email,
      fullName: u.fullName,
      phone: u.phone ?? null,
      avatarUrl: u.avatarUrl,
      authProvider: 'google',
    };
  } catch (error) {
    console.error('Token verification failed:', error);
    return null;
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const user = await resolveBearerUser(req.headers.authorization);
    if (!user) {
      res.status(401).json({ error: 'Please register to continue.' });
      return;
    }
    req.authUser = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Authentication check failed. Please try again.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const user = await resolveBearerUser(req.headers.authorization);
    if (user) {
      req.authUser = user;
    }
  } catch (error) {
    console.error('Optional auth lookup failed:', error);
  }
  next();
};
