import crypto from 'crypto';
import path from 'path';
import express from 'express';
import { eq } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import firebaseConfig from './firebase-applet-config.json';
import { db } from './src/db/index.ts';
import { users, notifications } from './src/db/schema.ts';
import {
  createItemReport,
  deleteItemReport,
  getAllItems,
  getAllMatches,
  getItemById,
  getMatchesForItem,
  getPlatformStats,
  getUserDashboardData,
  markNotificationRead,
  saveAiMatchesForItem,
  updateMatchStatus,
} from './src/db/queries.ts';
import {
  hashPassword,
  optionalAuth,
  requireAuth,
  signLocalSessionToken,
  verifyPassword,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  generateReportCode,
  rankCandidatesForMatching,
  sanitizeImageUrl,
} from './src/lib/matching.ts';
import { ITEM_CATEGORIES, type ItemCategory, type ItemMatch, type MatchStatus } from './src/lib/types.ts';
import { runGeminiMatching } from './src/server/ai-matcher.ts';

const PORT = 3000;

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));

  // --- Authentication Routes ---

  app.post('/api/auth/register', async (req, res) => {
    try {
      const fullName = String(req.body?.fullName ?? '').trim();
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const phone = String(req.body?.phone ?? '').trim();
      const phoneDigits = phone.replace(/\D/g, '');

      if (fullName.length < 2) {
        res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (phoneDigits.length < 7 || phoneDigits.length > 15) {
        res.status(400).json({ error: 'Please enter a valid phone number (7 to 15 digits).' });
        return;
      }

      const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
      let userRow: typeof users.$inferSelect;

      if (existing[0]) {
        const updated = await db
          .update(users)
          .set({
            fullName,
            phone,
          })
          .where(eq(users.id, existing[0].id))
          .returning();
        userRow = updated[0];
      } else {
        const uid = `local_${crypto.randomUUID()}`;
        const inserted = await db
          .insert(users)
          .values({
            uid,
            email,
            fullName,
            phone,
            authProvider: 'email',
          })
          .returning();
        userRow = inserted[0];

        await db.insert(notifications).values({
          userId: userRow.id,
          title: 'Welcome to FINDORA',
          message: 'Your registration is complete. Submit a lost or found report to launch AI visual matching.',
        });
      }

      const token = signLocalSessionToken(userRow.uid, userRow.email);
      res.status(201).json({
        token,
        user: {
          id: userRow.id,
          uid: userRow.uid,
          email: userRow.email,
          fullName: userRow.fullName,
          phone: userRow.phone ?? null,
          avatarUrl: userRow.avatarUrl,
          authProvider: 'email',
          createdAt: userRow.createdAt.toISOString(),
        },
      });
    } catch (error) {
      console.error('Register route error:', error);
      res.status(500).json({ error: 'Unable to complete registration right now. Please try again.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
      const found = rows[0];
      if (!found || !found.passwordHash || !verifyPassword(password, found.passwordHash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const token = signLocalSessionToken(found.uid, found.email);
      res.json({
        token,
        user: {
          id: found.id,
          uid: found.uid,
          email: found.email,
          fullName: found.fullName,
          avatarUrl: found.avatarUrl,
          authProvider: found.authProvider,
          createdAt: found.createdAt.toISOString(),
        },
      });
    } catch (error) {
      console.error('Login route error:', error);
      res.status(500).json({ error: 'Unable to sign in right now. Please try again.' });
    }
  });

  app.post('/api/auth/forgot-password', async (req, res) => {
    try {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Enter a valid email address.' });
        return;
      }

      const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
      const found = rows[0];

      if (!found || found.authProvider === 'google') {
        res.json({
          message:
            'If an email/password account exists for that address, a recovery code has been prepared.',
        });
        return;
      }

      const resetCode = String(crypto.randomInt(100000, 999999));
      const resetTokenHash = crypto.createHash('sha256').update(resetCode).digest('hex');
      const expiresAt = new Date(Date.now() + 1000 * 60 * 15);

      await db
        .update(users)
        .set({ resetTokenHash, resetTokenExpiresAt: expiresAt })
        .where(eq(users.id, found.id));

      res.json({
        message: 'Recovery code generated. Enter it below within 15 minutes to set a new password.',
        previewResetCode: resetCode,
      });
    } catch (error) {
      console.error('Forgot password error:', error);
      res.status(500).json({ error: 'Unable to process password reset request.' });
    }
  });

  app.post('/api/auth/reset-password', async (req, res) => {
    try {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const code = String(req.body?.code ?? '').trim();
      const newPassword = String(req.body?.newPassword ?? '');

      if (!email || !code || newPassword.length < 8) {
        res.status(400).json({ error: 'Provide email, 6-digit recovery code, and a password (8+ chars).' });
        return;
      }

      const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
      const found = rows[0];
      const hashedCode = crypto.createHash('sha256').update(code).digest('hex');

      if (
        !found ||
        !found.resetTokenHash ||
        !found.resetTokenExpiresAt ||
        found.resetTokenExpiresAt.getTime() < Date.now() ||
        found.resetTokenHash !== hashedCode
      ) {
        res.status(400).json({ error: 'Recovery code is invalid or expired.' });
        return;
      }

      await db
        .update(users)
        .set({
          passwordHash: hashPassword(newPassword),
          resetTokenHash: null,
          resetTokenExpiresAt: null,
        })
        .where(eq(users.id, found.id));

      res.json({ message: 'Password updated successfully. You can now sign in.' });
    } catch (error) {
      console.error('Reset password error:', error);
      res.status(500).json({ error: 'Unable to reset password.' });
    }
  });

  app.post('/api/auth/google-token', async (req, res) => {
    try {
      const accessToken = String(req.body?.accessToken ?? '').trim();
      if (!accessToken || accessToken.length > 4096) {
        res.status(400).json({ error: 'Missing Google access token.' });
        return;
      }

      const expectedClientId = (firebaseConfig as { oAuthClientId?: string }).oAuthClientId || '';
      const tokenInfoRes = await fetch('https://oauth2.googleapis.com/tokeninfo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ access_token: accessToken }).toString(),
      });
      if (!tokenInfoRes.ok) {
        res.status(401).json({ error: 'Google token verification failed.' });
        return;
      }
      const tokenInfo = (await tokenInfoRes.json()) as { aud?: string; azp?: string };
      if (
        expectedClientId &&
        tokenInfo.aud !== expectedClientId &&
        tokenInfo.azp !== expectedClientId
      ) {
        res.status(401).json({ error: 'Google token audience mismatch.' });
        return;
      }

      const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!userInfoRes.ok) {
        res.status(401).json({ error: 'Unable to fetch verified Google profile.' });
        return;
      }
      const profile = (await userInfoRes.json()) as {
        sub?: string;
        email?: string;
        email_verified?: boolean;
        name?: string;
        picture?: string;
      };

      if (!profile.sub || !profile.email || !profile.email_verified) {
        res.status(401).json({ error: 'Google account email must be verified.' });
        return;
      }

      const email = profile.email.toLowerCase();
      const uid = `google_${profile.sub}`;
      const fullName = profile.name || email.split('@')[0] || 'FINDORA Investigator';
      const avatarUrl = profile.picture || null;

      const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
      let userRow;
      if (existing[0]) {
        const updated = await db
          .update(users)
          .set({
            fullName: existing[0].fullName || fullName,
            avatarUrl: avatarUrl ?? existing[0].avatarUrl,
            authProvider: 'google',
          })
          .where(eq(users.id, existing[0].id))
          .returning();
        userRow = updated[0];
      } else {
        const inserted = await db
          .insert(users)
          .values({
            uid,
            email,
            fullName,
            avatarUrl,
            authProvider: 'google',
          })
          .returning();
        userRow = inserted[0];
        await db.insert(notifications).values({
          userId: userRow.id,
          title: 'Welcome to FINDORA',
          message: 'Your Google investigator profile is active. File a report to start AI visual matching.',
        });
      }

      const token = signLocalSessionToken(userRow.uid, userRow.email);
      res.json({
        token,
        user: {
          id: userRow.id,
          uid: userRow.uid,
          email: userRow.email,
          fullName: userRow.fullName,
          avatarUrl: userRow.avatarUrl,
          authProvider: 'google',
          createdAt: userRow.createdAt.toISOString(),
        },
      });
    } catch (error) {
      console.error('Google token login error:', error);
      res.status(500).json({ error: 'Unable to complete Google sign-in right now.' });
    }
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    res.json({ user: req.authUser });
  });

  // --- Platform Stats & Discovery ---

  app.get('/api/stats', async (_req, res) => {
    try {
      const stats = await getPlatformStats();
      res.json(stats);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load stats';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/items', async (_req, res) => {
    try {
      const allItems = await getAllItems();
      res.json({ items: allItems });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load items';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/items/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid report ID.' });
        return;
      }
      const item = await getItemById(id);
      if (!item) {
        res.status(404).json({ error: 'Report not found.' });
        return;
      }
      const itemMatches = await getMatchesForItem(id);
      res.json({ item, matches: itemMatches });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load report';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/items', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const rawType = req.body?.type;
      const type = rawType === 'found' ? 'found' : rawType === 'lost' ? 'lost' : null;
      if (!type) {
        res.status(400).json({ error: 'Report type must be "lost" or "found".' });
        return;
      }

      const itemName = String(req.body?.itemName ?? '').trim();
      const category = String(req.body?.category ?? '').trim() as ItemCategory;
      const description = String(req.body?.description ?? '').trim();
      const location = String(req.body?.location ?? '').trim();
      const eventDate = String(req.body?.eventDate ?? '').trim();
      const distinguishingFeatures = String(req.body?.distinguishingFeatures ?? '').trim() || null;
      const conditionOrStatus = String(req.body?.conditionOrStatus ?? '').trim() || null;
      const additionalInfo = String(req.body?.additionalInfo ?? '').trim() || null;
      const reporterName =
        String(req.body?.reporterName ?? '').trim() || req.authUser?.fullName || '';
      const reporterEmail = (
        String(req.body?.reporterEmail ?? '').trim() ||
        req.authUser?.email ||
        ''
      ).toLowerCase();

      if (itemName.length < 3) {
        res.status(400).json({ error: 'Item name must be at least 3 characters.' });
        return;
      }
      if (!ITEM_CATEGORIES.includes(category)) {
        res.status(400).json({ error: 'Invalid item category.' });
        return;
      }
      if (description.length < 12) {
        res.status(400).json({ error: 'Description must be at least 12 characters.' });
        return;
      }
      if (location.length < 3 || !eventDate) {
        res.status(400).json({ error: 'Location and event date/time are required.' });
        return;
      }
      if (reporterName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail)) {
        res.status(400).json({ error: 'Valid reporter name and email are required.' });
        return;
      }

      const rawImageUrl = req.body?.imageUrl ? String(req.body.imageUrl) : null;
      const imageUrl = sanitizeImageUrl(rawImageUrl);
      if (rawImageUrl && !imageUrl) {
        res.status(400).json({ error: 'Uploaded image format or size is invalid (max 2.5MB JPG/PNG/WebP).' });
        return;
      }

      const reportCode = generateReportCode(type);
      const created = await createItemReport({
        reportCode,
        type,
        userId: req.authUser?.id ?? null,
        reporterName,
        reporterEmail,
        itemName,
        category,
        description,
        imageUrl,
        location,
        eventDate,
        distinguishingFeatures,
        conditionOrStatus,
        additionalInfo,
      });

      // Run AI multimodal matching workflow against top pre-ranked opposite-type candidates
      const allItems = await getAllItems();
      const rankedCandidates = rankCandidatesForMatching(created, allItems, 4).map(
        (r) => r.candidate,
      );

      let foundMatches: ItemMatch[] = [];
      let aiMatchError: string | null = null;

      if (rankedCandidates.length > 0) {
        try {
          const evaluations = await runGeminiMatching(created, rankedCandidates);
          if (evaluations.length > 0) {
            foundMatches = await saveAiMatchesForItem(created, evaluations);
          }
        } catch (aiErr) {
          console.error('Gemini matching workflow error:', aiErr);
          aiMatchError =
            aiErr instanceof Error
              ? aiErr.message
              : 'AI visual matching service is temporarily unavailable.';
        }
      }

      const refreshedItem = (await getItemById(created.id)) ?? created;
      res.status(201).json({
        item: refreshedItem,
        matches: foundMatches,
        aiMatchError,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to submit report';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/items/:id/scan', async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid report ID.' });
        return;
      }
      const source = await getItemById(id);
      if (!source) {
        res.status(404).json({ error: 'Report not found.' });
        return;
      }
      const allItems = await getAllItems();
      const candidates = rankCandidatesForMatching(source, allItems, 4).map((r) => r.candidate);
      if (candidates.length === 0) {
        res.json({ matches: [], message: 'No opposite-type items available to compare yet.' });
        return;
      }

      const evaluations = await runGeminiMatching(source, candidates);
      const savedMatches = await saveAiMatchesForItem(source, evaluations);
      res.json({ matches: savedMatches });
    } catch (error) {
      console.error('On-demand AI scan failed:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'AI scan failed. Please check your Gemini API configuration.';
      res.status(502).json({ error: message });
    }
  });

  app.delete('/api/items/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid report ID.' });
        return;
      }
      const deleted = await deleteItemReport(id, req.authUser!.id);
      if (!deleted) {
        res.status(404).json({ error: 'Report not found or you do not have permission to delete it.' });
        return;
      }
      res.json({ deleted: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete report';
      res.status(500).json({ error: message });
    }
  });

  // --- Matches & Dashboard ---

  app.get('/api/matches', async (_req, res) => {
    try {
      const allMatches = await getAllMatches();
      res.json({ matches: allMatches });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load matches';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/matches/:id/status', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const status = String(req.body?.status ?? '') as MatchStatus;
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid match ID.' });
        return;
      }
      if (!['pending', 'verified', 'rejected', 'recovered'].includes(status)) {
        res.status(400).json({ error: 'Invalid match status.' });
        return;
      }
      const allMatches = await getAllMatches();
      const targetMatch = allMatches.find((m) => m.id === id);
      if (!targetMatch) {
        res.status(404).json({ error: 'Match record not found.' });
        return;
      }
      const lostOwner = targetMatch.lostItem?.userId ?? null;
      const foundOwner = targetMatch.foundItem?.userId ?? null;
      const isParticipantOrSeeded =
        (lostOwner === null && foundOwner === null) ||
        lostOwner === req.authUser!.id ||
        foundOwner === req.authUser!.id;
      if (!isParticipantOrSeeded) {
        res.status(403).json({ error: 'Only participants in this case can update its match status.' });
        return;
      }
      const updated = await updateMatchStatus(id, status);
      if (!updated) {
        res.status(404).json({ error: 'Match record not found.' });
        return;
      }
      res.json({ match: updated });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update match status';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/dashboard', requireAuth, async (req: AuthRequest, res) => {
    try {
      const data = await getUserDashboardData(req.authUser!.id, req.authUser!.email);
      res.json({
        profile: req.authUser,
        ...data,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load dashboard';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/notifications/:id/read', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid notification ID.' });
        return;
      }
      const updated = await markNotificationRead(id, req.authUser!.id);
      if (!updated) {
        res.status(404).json({ error: 'Notification not found.' });
        return;
      }
      res.json({ updated: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update notification';
      res.status(500).json({ error: message });
    }
  });

  // --- Frontend Serving (Vite Middleware in Dev / Static dist in Prod) ---

  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FINDORA server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
