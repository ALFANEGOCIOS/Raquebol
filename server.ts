import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, asc, desc, eq, inArray, or } from 'drizzle-orm';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';

import { db } from './src/db/index.ts';
import {
  assists,
  auditLogs,
  goals,
  knockoutRounds,
  matches,
  matchEvents,
  payments,
  penaltyShootouts,
  players,
  registrations,
  suspensions,
  teams,
  tournaments,
  tournamentSettings,
} from './src/db/schema.ts';
import { ensureDatabaseSeeded } from './src/db/seed.ts';
import {
  authenticateAdminCredentials,
  requireAdmin,
  signAdminToken,
  verifyAdminToken,
  type AuthRequest,
} from './src/middleware/auth.ts';
import { buildTeamDisplayName, computeTournamentAnalytics } from './src/shared/stats.ts';
import type {
  BootstrapPayload,
  MatchItem,
  PenaltyAttempt,
  PenaltyShootoutItem,
  PlayerRecord,
  RegistrationSummaryItem,
  SuspensionItem,
  TeamRecord,
} from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '4mb' }));

async function logAudit(
  actor: string,
  action: string,
  entityType: string,
  entityId: string | number,
  summary: string,
) {
  await db.insert(auditLogs).values({
    adminEmail: actor,
    action,
    entityType,
    entityId: String(entityId),
    summary,
  });
}

async function recalculateRegistrationStatus(registrationId: number) {
  const [reg] = await db
    .select()
    .from(registrations)
    .where(eq(registrations.id, registrationId))
    .limit(1);
  if (!reg) return;
  const regPayments = await db
    .select()
    .from(payments)
    .where(eq(payments.registrationId, registrationId));
  const paid = regPayments
    .filter((p) => p.status === 'Pagado')
    .reduce((sum, p) => sum + p.amountUsd, 0);
  const status = paid >= reg.teamFeeUsd ? 'Pagado' : paid > 0 ? 'Parcial' : 'Pendiente';
  await db.update(registrations).set({ status }).where(eq(registrations.id, registrationId));
}

async function ensureSixJornadas(tournamentId: number) {
  const existing = await db
    .select()
    .from(knockoutRounds)
    .where(eq(knockoutRounds.tournamentId, tournamentId));
  const existingNums = new Set(existing.map((r) => r.roundOrder));
  for (let j = 1; j <= 6; j++) {
    if (!existingNums.has(j)) {
      await db.insert(knockoutRounds).values({
        tournamentId,
        roundKey: `jornada-${j}`,
        roundName: `Jornada ${j}`,
        roundOrder: j,
        matchupSlot: 1,
      });
    }
  }
}

async function buildBootstrap(requestedTournamentId?: number): Promise<BootstrapPayload> {
  await ensureDatabaseSeeded();

  const allTournaments = await db
    .select()
    .from(tournaments)
    .orderBy(desc(tournaments.isActive), asc(tournaments.id));

  const activeTournament =
    (requestedTournamentId
      ? allTournaments.find((t) => t.id === requestedTournamentId)
      : allTournaments.find((t) => t.isActive)) ?? allTournaments[0];

  await ensureSixJornadas(activeTournament.id);

  const [settingsRow] = await db
    .select()
    .from(tournamentSettings)
    .where(eq(tournamentSettings.tournamentId, activeTournament.id))
    .limit(1);

  const settings = settingsRow ?? {
    id: 0,
    tournamentId: activeTournament.id,
    mvpWeightGoal: 4,
    mvpWeightAssist: 2.5,
    mvpWeightCleanSheet: 3,
    mvpWeightWin: 2,
    autoAdvanceBracket: false,
  };

  const teamRows = await db
    .select()
    .from(teams)
    .where(eq(teams.tournamentId, activeTournament.id))
    .orderBy(asc(teams.seed), asc(teams.id));

  const teamIds = teamRows.map((t) => t.id);
  const playerRows =
    teamIds.length > 0
      ? await db
          .select()
          .from(players)
          .where(inArray(players.teamId, teamIds))
          .orderBy(desc(players.isPrimary), asc(players.id))
      : [];

  const formattedPlayers: PlayerRecord[] = playerRows.map((p) => {
    let achievements: string[] = [];
    try {
      achievements = JSON.parse(p.achievementsJson);
    } catch {
      achievements = [];
    }
    return {
      id: p.id,
      teamId: p.teamId,
      firstName: p.firstName,
      lastName: p.lastName,
      fullName: p.fullName,
      photoUrl: p.photoUrl,
      jerseyNumber: p.jerseyNumber,
      preferredRole: p.preferredRole,
      isPrimary: p.isPrimary,
      bio: p.bio,
      achievements,
    };
  });

  const formattedTeams: TeamRecord[] = teamRows.map((t) => ({
    id: t.id,
    tournamentId: t.tournamentId,
    displayName: t.displayName,
    primaryPlayerName: t.primaryPlayerName,
    accentColor: t.accentColor,
    logoUrl: t.logoUrl,
    seed: t.seed,
    isCustomName: t.isCustomName,
    players: formattedPlayers.filter((p) => p.teamId === t.id),
  }));

  const roundRows = await db
    .select()
    .from(knockoutRounds)
    .where(eq(knockoutRounds.tournamentId, activeTournament.id))
    .orderBy(asc(knockoutRounds.roundOrder), asc(knockoutRounds.matchupSlot));
  const roundMap = new Map(roundRows.map((r) => [r.id, r]));

  const matchRows = await db
    .select()
    .from(matches)
    .where(eq(matches.tournamentId, activeTournament.id))
    .orderBy(asc(matches.scheduledAt), asc(matches.id));

  const matchIds = matchRows.map((m) => m.id);
  const [eventRows, goalRows, suspensionRows, shootoutRows] = await Promise.all([
    matchIds.length > 0
      ? db
          .select()
          .from(matchEvents)
          .where(inArray(matchEvents.matchId, matchIds))
          .orderBy(asc(matchEvents.minuteSeconds), asc(matchEvents.id))
      : Promise.resolve([]),
    matchIds.length > 0
      ? db
          .select()
          .from(goals)
          .where(inArray(goals.matchId, matchIds))
          .orderBy(asc(goals.matchSecond), asc(goals.id))
      : Promise.resolve([]),
    matchIds.length > 0
      ? db
          .select()
          .from(suspensions)
          .where(inArray(suspensions.matchId, matchIds))
          .orderBy(desc(suspensions.createdAt))
      : Promise.resolve([]),
    roundRows.length > 0
      ? db
          .select()
          .from(penaltyShootouts)
          .where(inArray(penaltyShootouts.roundId, roundRows.map((r) => r.id)))
      : Promise.resolve([]),
  ]);

  const formattedSuspensions: SuspensionItem[] = suspensionRows.map((s) => {
    const elapsedSec = Math.floor((Date.now() - new Date(s.startedAt).getTime()) / 1000);
    const liveRemaining = s.isActive
      ? Math.max(0, s.initialSeconds - s.deductedSeconds - elapsedSec)
      : 0;
    return {
      id: s.id,
      matchId: s.matchId,
      eventId: s.eventId,
      teamId: s.teamId,
      playerId: s.playerId,
      startedAt: new Date(s.startedAt).toISOString(),
      initialSeconds: s.initialSeconds,
      deductedSeconds: s.deductedSeconds,
      remainingSeconds: liveRemaining,
      isActive: s.isActive && liveRemaining > 0,
      completedAt: s.completedAt ? new Date(s.completedAt).toISOString() : null,
      reason: s.reason,
    };
  });

  const formattedMatches: MatchItem[] = matchRows.map((m) => {
    const rnd = roundMap.get(m.roundId);
    return {
      id: m.id,
      tournamentId: m.tournamentId,
      roundId: m.roundId,
      roundName: rnd?.roundName ?? 'Jornada',
      roundKey: rnd?.roundKey ?? 'jornada',
      leg: m.leg,
      scheduledAt: new Date(m.scheduledAt).toISOString(),
      status: m.status as MatchItem['status'],
      teamAId: m.teamAId,
      teamBId: m.teamBId,
      scoreA: m.scoreA,
      scoreB: m.scoreB,
      goalkeeperAId: m.goalkeeperAId,
      goalkeeperBId: m.goalkeeperBId,
      refereeName: m.refereeName,
      notes: m.notes,
      events: eventRows
        .filter((e) => e.matchId === m.id)
        .map((e) => ({
          ...e,
          createdAt: new Date(e.createdAt).toISOString(),
        })),
      suspensions: formattedSuspensions.filter((s) => s.matchId === m.id),
      goals: goalRows
        .filter((g) => g.matchId === m.id)
        .map((g) => ({
          id: g.id,
          eventId: g.eventId,
          teamId: g.teamId,
          scorerId: g.scorerId,
          assisterId: g.assisterId,
          goalZone: g.goalZone === 'lower' ? 'lower' : 'upper',
          matchSecond: g.matchSecond,
          createdAt: new Date(g.createdAt).toISOString(),
        })),
    };
  });

  const formattedShootouts: PenaltyShootoutItem[] = shootoutRows.map((sh) => {
    let attempts: PenaltyAttempt[] = [];
    try {
      attempts = JSON.parse(sh.attemptsJson);
    } catch {
      attempts = [];
    }
    return {
      id: sh.id,
      roundId: sh.roundId,
      teamAId: sh.teamAId,
      teamBId: sh.teamBId,
      scoreA: sh.scoreA,
      scoreB: sh.scoreB,
      winnerTeamId: sh.winnerTeamId,
      attempts,
    };
  });

  const { bracketRounds, teamStats, playerStats, records, currentRound } =
    computeTournamentAnalytics({
      teams: formattedTeams,
      players: formattedPlayers,
      rounds: roundRows,
      matches: formattedMatches,
      shootouts: formattedShootouts,
      settings,
    });

  const regRows = await db
    .select()
    .from(registrations)
    .where(eq(registrations.tournamentId, activeTournament.id))
    .orderBy(asc(registrations.id));
  const regIds = regRows.map((r) => r.id);
  const payRows =
    regIds.length > 0
      ? await db
          .select()
          .from(payments)
          .where(inArray(payments.registrationId, regIds))
          .orderBy(desc(payments.createdAt))
      : [];

  const teamById = new Map(formattedTeams.map((t) => [t.id, t]));
  const formattedRegs: RegistrationSummaryItem[] = regRows.map((r) => {
    const t = teamById.get(r.teamId);
    const rPays = payRows.filter((p) => p.registrationId === r.id);
    const paidUsd = rPays
      .filter((p) => p.status === 'Pagado')
      .reduce((sum, p) => sum + p.amountUsd, 0);
    return {
      id: r.id,
      tournamentId: r.tournamentId,
      teamId: r.teamId,
      teamName: t?.displayName ?? 'Equipo',
      accentColor: t?.accentColor ?? '#B6FF32',
      teamFeeUsd: r.teamFeeUsd,
      playerAFeeUsd: r.playerAFeeUsd,
      playerBFeeUsd: r.playerBFeeUsd,
      paidUsd,
      outstandingUsd: Math.max(0, r.teamFeeUsd - paidUsd),
      status: r.status,
      notes: r.notes,
      payments: rPays.map((p) => ({
        ...p,
        paidAt: p.paidAt ? new Date(p.paidAt).toISOString() : null,
        createdAt: new Date(p.createdAt).toISOString(),
      })),
    };
  });

  const totalExpectedUsd = formattedRegs.reduce((s, r) => s + r.teamFeeUsd, 0);
  const totalCollectedUsd = formattedRegs.reduce((s, r) => s + r.paidUsd, 0);

  const auditRows = await db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(40);

  const upcomingMatches = formattedMatches
    .filter((m) => m.status === 'Programado' && m.teamAId && m.teamBId)
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());

  const completedMatchesList = formattedMatches
    .filter((m) => m.status === 'Finalizado')
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());

  const topScorer = playerStats.some((p) => p.goals > 0) ? playerStats[0] : null;
  const topAssister =
    playerStats.some((p) => p.assists > 0)
      ? playerStats.slice().sort((a, b) => b.assists - a.assists || b.goals - a.goals)[0]
      : null;

  const bestGoalkeeper =
    playerStats
      .filter((p) => p.matchesAsGoalkeeper > 0)
      .sort(
        (a, b) =>
          a.avgGoalsConcededAsGk - b.avgGoalsConcededAsGk ||
          b.cleanSheets - a.cleanSheets ||
          b.matchesAsGoalkeeper - a.matchesAsGoalkeeper,
      )[0] ?? null;

  const mvp = playerStats.some((p) => p.mvpScore > 0)
    ? playerStats.slice().sort((a, b) => b.mvpScore - a.mvpScore)[0]
    : null;

  return {
    tournaments: allTournaments,
    activeTournament,
    settings,
    teams: formattedTeams,
    players: formattedPlayers,
    rounds: bracketRounds,
    matches: formattedMatches,
    activeSuspensions: formattedSuspensions.filter((s) => s.isActive),
    teamStats,
    playerStats,
    records,
    registrations: formattedRegs,
    finance: {
      totalExpectedUsd,
      totalCollectedUsd,
      totalOutstandingUsd: Math.max(0, totalExpectedUsd - totalCollectedUsd),
      paidTeamsCount: formattedRegs.filter((r) => r.status === 'Pagado').length,
      totalTeamsCount: formattedRegs.length,
    },
    auditLogs: auditRows.map((a) => ({
      ...a,
      createdAt: new Date(a.createdAt).toISOString(),
    })),
    summary: {
      teamsCount: formattedTeams.length,
      playersCount: formattedPlayers.length,
      currentRound,
      totalGoals: goalRows.length,
      completedMatches: completedMatchesList.length,
      liveMatches: formattedMatches.filter((m) => m.status === 'En juego').length,
      nextMatch: upcomingMatches[0] ?? null,
      latestMatch: completedMatchesList[0] ?? null,
      leader: teamStats[0] ?? null,
      topScorer,
      topAssister,
      bestGoalkeeper,
      mvp,
    },
  };
}

// =======================
// PUBLIC API ROUTES
// =======================

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/bootstrap', async (req, res) => {
  try {
    const tid = req.query.tournamentId ? Number(req.query.tournamentId) : undefined;
    const payload = await buildBootstrap(Number.isFinite(tid) ? tid : undefined);
    res.json(payload);
  } catch (error) {
    console.error('Bootstrap error:', error);
    res.status(500).json({ error: 'No se pudo cargar la información de la liga.' });
  }
});

// =======================
// ADMIN USERNAME / PASSWORD AUTH
// =======================

app.post('/api/auth/login', async (req, res) => {
  const schema = z.object({
    username: z.string().min(1).max(64),
    password: z.string().min(1).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Ingresa tu usuario y contraseña.' });
    return;
  }
  try {
    const session = await authenticateAdminCredentials(parsed.data.username, parsed.data.password);
    if (!session) {
      res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
      return;
    }
    const token = signAdminToken({
      username: session.username,
      displayName: session.displayName,
      role: session.role,
    });
    res.json({
      token,
      user: {
        username: session.username,
        displayName: session.displayName,
        role: session.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Error al verificar credenciales.' });
  }
});

app.get('/api/auth/me', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'No autenticado.' });
    return;
  }
  const session = verifyAdminToken(authHeader.slice('Bearer '.length).trim());
  if (!session) {
    res.status(401).json({ error: 'Sesión expirada.' });
    return;
  }
  res.json({
    username: session.username,
    displayName: session.displayName,
    role: session.role,
    isAdmin: true,
  });
});

// =======================
// ADMIN API ROUTES
// =======================

app.post('/api/admin/tournaments', requireAdmin, async (req: AuthRequest, res) => {
  const schema = z.object({
    name: z.string().min(3).max(120),
    season: z.string().min(2).max(40).default('Temporada 2'),
    location: z.string().min(2).max(140).default('Cancha Central de Concreto'),
    entryFeeTeamUsd: z.number().int().min(0).max(10000000).default(100),
    entryFeePlayerUsd: z.number().int().min(0).max(5000000).default(50),
    setActive: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Datos de la liga inválidos.' });
    return;
  }
  try {
    const d = parsed.data;
    const slug =
      d.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
      '-' +
      Date.now().toString().slice(-4);

    if (d.setActive) {
      await db.update(tournaments).set({ isActive: false });
    }
    const [created] = await db
      .insert(tournaments)
      .values({
        name: d.name,
        slug,
        season: d.season,
        location: d.location,
        entryFeeTeamUsd: d.entryFeeTeamUsd,
        entryFeePlayerUsd: d.entryFeePlayerUsd,
        status: 'En curso',
        isActive: d.setActive,
      })
      .returning();

    await db.insert(tournamentSettings).values({
      tournamentId: created.id,
      mvpWeightGoal: 4,
      mvpWeightAssist: 2.5,
      mvpWeightCleanSheet: 3,
      mvpWeightWin: 2,
      autoAdvanceBracket: false,
    });

    await ensureSixJornadas(created.id);

    await logAudit(
      req.admin!.username,
      'CREAR_LIGA',
      'league',
      created.id,
      `Creó la liga "${created.name}" de 6 jornadas.`,
    );

    res.status(201).json(await buildBootstrap(created.id));
  } catch (error) {
    console.error('Create league error:', error);
    res.status(500).json({ error: 'Error al crear la liga.' });
  }
});

app.patch('/api/admin/tournaments/:id/fees', requireAdmin, async (req: AuthRequest, res) => {
  const tournamentId = Number(req.params.id);
  const schema = z.object({
    entryFeeTeamUsd: z.number().int().min(0).max(10000000),
    entryFeePlayerUsd: z.number().int().min(0).max(5000000),
    syncExisting: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isFinite(tournamentId) || !parsed.success) {
    res.status(400).json({ error: 'Valores de cuota en CUP inválidos.' });
    return;
  }
  try {
    const d = parsed.data;
    const [updated] = await db
      .update(tournaments)
      .set({
        entryFeeTeamUsd: d.entryFeeTeamUsd,
        entryFeePlayerUsd: d.entryFeePlayerUsd,
      })
      .where(eq(tournaments.id, tournamentId))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Liga no encontrada.' });
      return;
    }

    if (d.syncExisting) {
      const tRegs = await db
        .select()
        .from(registrations)
        .where(eq(registrations.tournamentId, tournamentId));
      await db
        .update(registrations)
        .set({
          teamFeeUsd: d.entryFeeTeamUsd,
          playerAFeeUsd: d.entryFeePlayerUsd,
          playerBFeeUsd: d.entryFeePlayerUsd,
        })
        .where(eq(registrations.tournamentId, tournamentId));
      for (const r of tRegs) {
        await recalculateRegistrationStatus(r.id);
      }
    }

    await logAudit(
      req.admin!.username,
      'ACTUALIZAR_CUOTAS',
      'league',
      tournamentId,
      `Actualizó cuotas de inscripción a ${d.entryFeeTeamUsd.toLocaleString('es-ES')} CUP por equipo (${d.entryFeePlayerUsd.toLocaleString('es-ES')} CUP por jugador).`,
    );

    res.json(await buildBootstrap(tournamentId));
  } catch (error) {
    console.error('Update fees error:', error);
    res.status(500).json({ error: 'Error al actualizar los precios en CUP.' });
  }
});

app.patch('/api/admin/settings', requireAdmin, async (req: AuthRequest, res) => {
  const schema = z.object({
    tournamentId: z.number().int().positive(),
    mvpWeightGoal: z.number().min(0).max(20),
    mvpWeightAssist: z.number().min(0).max(20),
    mvpWeightCleanSheet: z.number().min(0).max(20),
    mvpWeightWin: z.number().min(0).max(20),
    autoAdvanceBracket: z.boolean().default(false),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Configuración inválida.' });
    return;
  }
  try {
    const d = parsed.data;
    await db
      .insert(tournamentSettings)
      .values({
        tournamentId: d.tournamentId,
        mvpWeightGoal: d.mvpWeightGoal,
        mvpWeightAssist: d.mvpWeightAssist,
        mvpWeightCleanSheet: d.mvpWeightCleanSheet,
        mvpWeightWin: d.mvpWeightWin,
        autoAdvanceBracket: d.autoAdvanceBracket,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: tournamentSettings.tournamentId,
        set: {
          mvpWeightGoal: d.mvpWeightGoal,
          mvpWeightAssist: d.mvpWeightAssist,
          mvpWeightCleanSheet: d.mvpWeightCleanSheet,
          mvpWeightWin: d.mvpWeightWin,
          autoAdvanceBracket: d.autoAdvanceBracket,
          updatedAt: new Date(),
        },
      });
    await logAudit(
      req.admin!.username,
      'ACTUALIZAR_CONFIG',
      'settings',
      d.tournamentId,
      `Actualizó ponderaciones JMV (Gol: ${d.mvpWeightGoal}, Asist: ${d.mvpWeightAssist}).`,
    );
    res.json(await buildBootstrap(d.tournamentId));
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Error al guardar configuración.' });
  }
});

function isValidLogoUrl(url: string): boolean {
  if (!url) return true;
  if (url.length > 480_000) return false;
  if (url.startsWith('/') || url.startsWith('https://')) return true;
  return /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(url);
}

// Proper Team Name registration with 2 players
app.post('/api/admin/teams', requireAdmin, async (req: AuthRequest, res) => {
  const schema = z.object({
    tournamentId: z.number().int().positive(),
    displayName: z.string().min(2).max(80),
    accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#B6FF32'),
    logoUrl: z.string().max(480_000).optional().default(''),
    player1: z.object({
      firstName: z.string().min(2).max(40),
      lastName: z.string().max(60).optional().default(''),
      jerseyNumber: z.number().int().min(1).max(99).default(7),
      preferredRole: z.enum(['Ofensivo', 'Defensivo', 'Mixto']).default('Ofensivo'),
    }),
    player2: z.object({
      firstName: z.string().min(2).max(40),
      lastName: z.string().max(60).optional().default(''),
      jerseyNumber: z.number().int().min(1).max(99).default(4),
      preferredRole: z.enum(['Ofensivo', 'Defensivo', 'Mixto']).default('Defensivo'),
    }),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Ingresa el nombre propio del equipo y los datos de sus dos jugadores.',
    });
    return;
  }
  const d = parsed.data;
  if (!isValidLogoUrl(d.logoUrl)) {
    res.status(400).json({ error: 'Formato de logo inválido. Usa PNG, JPG, WebP o GIF.' });
    return;
  }
  try {
    const existingTeams = await db
      .select({ id: teams.id })
      .from(teams)
      .where(eq(teams.tournamentId, d.tournamentId));
    const displayName = buildTeamDisplayName(d.displayName);

    const [createdTeam] = await db
      .insert(teams)
      .values({
        tournamentId: d.tournamentId,
        displayName,
        primaryPlayerName: d.player1.firstName.trim(),
        accentColor: d.accentColor,
        logoUrl: d.logoUrl,
        seed: existingTeams.length + 1,
        isCustomName: true,
      })
      .returning();

    const p1First = d.player1.firstName.trim();
    const p1Last = (d.player1.lastName ?? '').trim();
    const p2First = d.player2.firstName.trim();
    const p2Last = (d.player2.lastName ?? '').trim();

    await db.insert(players).values([
      {
        teamId: createdTeam.id,
        firstName: p1First,
        lastName: p1Last,
        fullName: p1Last ? `${p1First} ${p1Last}` : p1First,
        jerseyNumber: d.player1.jerseyNumber,
        preferredRole: d.player1.preferredRole,
        isPrimary: true,
        bio: 'Jugador oficial inscrito en RAQUEBOL LEAGUE.',
        achievementsJson: '[]',
      },
      {
        teamId: createdTeam.id,
        firstName: p2First,
        lastName: p2Last,
        fullName: p2Last ? `${p2First} ${p2Last}` : p2First,
        jerseyNumber: d.player2.jerseyNumber,
        preferredRole: d.player2.preferredRole,
        isPrimary: false,
        bio: 'Jugador oficial inscrito en RAQUEBOL LEAGUE.',
        achievementsJson: '[]',
      },
    ]);

    const [tInfo] = await db
      .select()
      .from(tournaments)
      .where(eq(tournaments.id, d.tournamentId))
      .limit(1);

    await db.insert(registrations).values({
      tournamentId: d.tournamentId,
      teamId: createdTeam.id,
      teamFeeUsd: tInfo?.entryFeeTeamUsd ?? 100,
      playerAFeeUsd: tInfo?.entryFeePlayerUsd ?? 50,
      playerBFeeUsd: tInfo?.entryFeePlayerUsd ?? 50,
      status: 'Pendiente',
      notes: 'Pendiente de registro de pago.',
    });

    await logAudit(
      req.admin!.username,
      'INSCRIBIR_EQUIPO',
      'team',
      createdTeam.id,
      `Inscribió al club "${displayName}" (${d.player1.firstName} y ${d.player2.firstName}).`,
    );

    res.status(201).json(await buildBootstrap(d.tournamentId));
  } catch (error) {
    console.error('Create team error:', error);
    res.status(500).json({ error: 'Error al registrar el equipo.' });
  }
});

app.patch('/api/admin/teams/:id', requireAdmin, async (req: AuthRequest, res) => {
  const teamId = Number(req.params.id);
  const schema = z.object({
    displayName: z.string().min(2).max(80).optional(),
    accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    logoUrl: z.string().max(480_000).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isFinite(teamId) || !parsed.success) {
    res.status(400).json({ error: 'Datos de equipo inválidos.' });
    return;
  }
  if (parsed.data.logoUrl !== undefined && !isValidLogoUrl(parsed.data.logoUrl)) {
    res.status(400).json({ error: 'Formato de logo inválido. Usa PNG, JPG, WebP o GIF.' });
    return;
  }
  try {
    const updateData: Partial<typeof teams.$inferInsert> = {};
    if (parsed.data.displayName !== undefined) {
      updateData.displayName = parsed.data.displayName.trim();
      updateData.isCustomName = true;
    }
    if (parsed.data.accentColor !== undefined) {
      updateData.accentColor = parsed.data.accentColor;
    }
    if (parsed.data.logoUrl !== undefined) {
      updateData.logoUrl = parsed.data.logoUrl;
    }
    if (Object.keys(updateData).length === 0) {
      res.status(400).json({ error: 'No hay cambios para guardar.' });
      return;
    }
    const [updated] = await db
      .update(teams)
      .set(updateData)
      .where(eq(teams.id, teamId))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Equipo no encontrado.' });
      return;
    }
    await logAudit(
      req.admin!.username,
      'EDITAR_EQUIPO',
      'team',
      teamId,
      parsed.data.logoUrl !== undefined && parsed.data.displayName === undefined
        ? `${parsed.data.logoUrl ? 'Actualizó' : 'Quitó'} el escudo del equipo "${updated.displayName}".`
        : `Actualizó datos del equipo "${updated.displayName}".`,
    );
    res.json(await buildBootstrap(updated.tournamentId));
  } catch (error) {
    console.error('Update team error:', error);
    res.status(500).json({ error: 'Error al actualizar el equipo.' });
  }
});

app.delete('/api/admin/teams/:id', requireAdmin, async (req: AuthRequest, res) => {
  const teamId = Number(req.params.id);
  if (!Number.isFinite(teamId)) {
    res.status(400).json({ error: 'ID inválido.' });
    return;
  }
  try {
    const [existing] = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Equipo no encontrado.' });
      return;
    }
    await db
      .delete(matches)
      .where(
        and(
          eq(matches.tournamentId, existing.tournamentId),
          or(eq(matches.teamAId, teamId), eq(matches.teamBId, teamId)),
        ),
      );
    await db.delete(teams).where(eq(teams.id, teamId));
    await logAudit(
      req.admin!.username,
      'ELIMINAR_EQUIPO',
      'team',
      teamId,
      `Eliminó al equipo "${existing.displayName}", sus jugadores y sus partidos asociados.`,
    );
    res.json(await buildBootstrap(existing.tournamentId));
  } catch (error) {
    console.error('Delete team error:', error);
    res.status(500).json({ error: 'Error al eliminar el equipo.' });
  }
});

app.patch('/api/admin/players/:id', requireAdmin, async (req: AuthRequest, res) => {
  const playerId = Number(req.params.id);
  const schema = z.object({
    firstName: z.string().min(2).max(40).optional(),
    lastName: z.string().max(60).optional(),
    jerseyNumber: z.number().int().min(1).max(99).optional(),
    preferredRole: z.enum(['Ofensivo', 'Defensivo', 'Mixto']).optional(),
    bio: z.string().max(400).optional(),
    photoUrl: z.string().max(2500000).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isFinite(playerId) || !parsed.success) {
    res.status(400).json({ error: 'Datos del jugador inválidos.' });
    return;
  }
  try {
    const [existing] = await db.select().from(players).where(eq(players.id, playerId)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Jugador no encontrado.' });
      return;
    }
    const firstName = parsed.data.firstName?.trim() ?? existing.firstName;
    const lastName = parsed.data.lastName?.trim() ?? existing.lastName;
    const photoUrl = parsed.data.photoUrl ?? existing.photoUrl;
    if (
      photoUrl &&
      !photoUrl.startsWith('/') &&
      !photoUrl.startsWith('https://') &&
      !/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(photoUrl)
    ) {
      res.status(400).json({ error: 'Formato de fotografía inválido. Usa PNG, JPG, WebP o GIF.' });
      return;
    }

    const [updated] = await db
      .update(players)
      .set({
        firstName,
        lastName,
        fullName: lastName ? `${firstName} ${lastName}` : firstName,
        jerseyNumber: parsed.data.jerseyNumber ?? existing.jerseyNumber,
        preferredRole: parsed.data.preferredRole ?? existing.preferredRole,
        bio: parsed.data.bio ?? existing.bio,
        photoUrl,
      })
      .where(eq(players.id, playerId))
      .returning();

    if (existing.isPrimary && firstName !== existing.firstName) {
      await db
        .update(teams)
        .set({ primaryPlayerName: firstName })
        .where(eq(teams.id, existing.teamId));
    }

    const [team] = await db.select().from(teams).where(eq(teams.id, existing.teamId)).limit(1);
    await logAudit(
      req.admin!.username,
      'EDITAR_JUGADOR',
      'player',
      playerId,
      `Actualizó la ficha del jugador "${updated.fullName}".`,
    );
    res.json(await buildBootstrap(team?.tournamentId));
  } catch (error) {
    console.error('Update player error:', error);
    res.status(500).json({ error: 'Error al actualizar el jugador.' });
  }
});

// Create a match manually in any of the 6 Jornadas
app.post('/api/admin/matches', requireAdmin, async (req: AuthRequest, res) => {
  const schema = z.object({
    tournamentId: z.number().int().positive(),
    jornadaNumber: z.number().int().min(1).max(6),
    teamAId: z.number().int().positive(),
    teamBId: z.number().int().positive(),
    scheduledAt: z.string(),
    refereeName: z.string().max(80).default('Árbitro Oficial'),
    notes: z.string().max(300).default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Datos del partido inválidos.' });
    return;
  }
  if (parsed.data.teamAId === parsed.data.teamBId) {
    res.status(400).json({ error: 'Selecciona dos equipos diferentes.' });
    return;
  }
  try {
    const d = parsed.data;
    await ensureSixJornadas(d.tournamentId);
    const [rnd] = await db
      .select()
      .from(knockoutRounds)
      .where(
        and(
          eq(knockoutRounds.tournamentId, d.tournamentId),
          eq(knockoutRounds.roundOrder, d.jornadaNumber),
        ),
      )
      .limit(1);

    const tAPlayers = await db.select().from(players).where(eq(players.teamId, d.teamAId));
    const tBPlayers = await db.select().from(players).where(eq(players.teamId, d.teamBId));

    const [created] = await db
      .insert(matches)
      .values({
        tournamentId: d.tournamentId,
        roundId: rnd.id,
        leg: d.jornadaNumber,
        scheduledAt: new Date(d.scheduledAt),
        status: 'Programado',
        teamAId: d.teamAId,
        teamBId: d.teamBId,
        goalkeeperAId: tAPlayers[1]?.id ?? tAPlayers[0]?.id ?? null,
        goalkeeperBId: tBPlayers[1]?.id ?? tBPlayers[0]?.id ?? null,
        refereeName: d.refereeName || 'Árbitro Oficial',
        notes: d.notes,
      })
      .returning();

    await logAudit(
      req.admin!.username,
      'CREAR_PARTIDO',
      'match',
      created.id,
      `Programó partido en Jornada ${d.jornadaNumber}.`,
    );
    res.status(201).json(await buildBootstrap(d.tournamentId));
  } catch (error) {
    console.error('Create match error:', error);
    res.status(500).json({ error: 'Error al programar el partido.' });
  }
});

// Auto-generate balanced 6-Jornada League schedule
app.post('/api/admin/league/generate', requireAdmin, async (req: AuthRequest, res) => {
  const schema = z.object({
    tournamentId: z.number().int().positive(),
    shuffle: z.boolean().default(false),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Solicitud inválida.' });
    return;
  }
  try {
    const { tournamentId, shuffle } = parsed.data;
    const tTeams = await db
      .select()
      .from(teams)
      .where(eq(teams.tournamentId, tournamentId))
      .orderBy(asc(teams.seed), asc(teams.id));

    if (tTeams.length < 2) {
      res.status(400).json({ error: 'Inscribe al menos 2 equipos para generar las 6 jornadas.' });
      return;
    }

    await ensureSixJornadas(tournamentId);
    const roundRows = await db
      .select()
      .from(knockoutRounds)
      .where(eq(knockoutRounds.tournamentId, tournamentId))
      .orderBy(asc(knockoutRounds.roundOrder));

    // Clear existing matches before regenerating calendar
    await db.delete(matches).where(eq(matches.tournamentId, tournamentId));

    const list: Array<typeof tTeams[number] | null> = shuffle
      ? [...tTeams].sort(() => Math.random() - 0.5)
      : [...tTeams];
    if (list.length % 2 === 1) list.push(null); // bye

    const n = list.length;
    const rotating = list.slice(1);
    const baseTime = Date.now() + 86400000;
    let totalCreated = 0;

    // Fetch players map for default goalkeepers
    const allPlayers = await db
      .select()
      .from(players)
      .where(inArray(players.teamId, tTeams.map((t) => t.id)));

    for (let j = 0; j < 6; j++) {
      const rnd = roundRows.find((r) => r.roundOrder === j + 1);
      if (!rnd) continue;

      const cur = [list[0], ...rotating];
      const matchesInRound: Array<{ a: typeof tTeams[number]; b: typeof tTeams[number] }> = [];
      for (let i = 0; i < n / 2; i++) {
        const a = cur[i];
        const b = cur[n - 1 - i];
        if (a && b) {
          // Flip home/away on second cycle for fairness
          const flip = Math.floor(j / Math.max(1, n - 1)) % 2 === 1;
          matchesInRound.push(flip ? { a: b, b: a } : { a, b });
        }
      }

      for (let idx = 0; idx < matchesInRound.length; idx++) {
        const pair = matchesInRound[idx];
        const pA = allPlayers.filter((p) => p.teamId === pair.a.id);
        const pB = allPlayers.filter((p) => p.teamId === pair.b.id);
        await db.insert(matches).values({
          tournamentId,
          roundId: rnd.id,
          leg: j + 1,
          scheduledAt: new Date(baseTime + j * 7 * 86400000 + idx * 3600000),
          status: 'Programado',
          teamAId: pair.a.id,
          teamBId: pair.b.id,
          goalkeeperAId: pA[1]?.id ?? pA[0]?.id ?? null,
          goalkeeperBId: pB[1]?.id ?? pB[0]?.id ?? null,
          refereeName: 'Árbitro Oficial',
          notes: `Liga · Jornada ${j + 1}`,
        });
        totalCreated += 1;
      }

      // Circle method rotation
      rotating.unshift(rotating.pop()!);
    }

    await logAudit(
      req.admin!.username,
      'GENERAR_CALENDARIO',
      'league',
      tournamentId,
      `Generó calendario de 6 jornadas (${totalCreated} partidos) para ${tTeams.length} equipos.`,
    );
    res.json(await buildBootstrap(tournamentId));
  } catch (error) {
    console.error('Generate league schedule error:', error);
    res.status(500).json({ error: 'Error al generar el calendario de 6 jornadas.' });
  }
});

app.patch('/api/admin/matches/:id', requireAdmin, async (req: AuthRequest, res) => {
  const matchId = Number(req.params.id);
  const schema = z.object({
    status: z.enum(['Programado', 'En juego', 'Finalizado', 'Aplazado']).optional(),
    scheduledAt: z.string().optional(),
    refereeName: z.string().max(80).optional(),
    goalkeeperAId: z.number().int().nullable().optional(),
    goalkeeperBId: z.number().int().nullable().optional(),
    notes: z.string().max(400).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isFinite(matchId) || !parsed.success) {
    res.status(400).json({ error: 'Datos del partido inválidos.' });
    return;
  }
  try {
    const [existing] = await db.select().from(matches).where(eq(matches.id, matchId)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Partido no encontrado.' });
      return;
    }
    const updatePayload: Partial<typeof matches.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (parsed.data.status) updatePayload.status = parsed.data.status;
    if (parsed.data.scheduledAt) updatePayload.scheduledAt = new Date(parsed.data.scheduledAt);
    if (parsed.data.refereeName !== undefined) updatePayload.refereeName = parsed.data.refereeName;
    if (parsed.data.goalkeeperAId !== undefined) updatePayload.goalkeeperAId = parsed.data.goalkeeperAId;
    if (parsed.data.goalkeeperBId !== undefined) updatePayload.goalkeeperBId = parsed.data.goalkeeperBId;
    if (parsed.data.notes !== undefined) updatePayload.notes = parsed.data.notes;

    const [updated] = await db
      .update(matches)
      .set(updatePayload)
      .where(eq(matches.id, matchId))
      .returning();

    await logAudit(
      req.admin!.username,
      'ACTUALIZAR_PARTIDO',
      'match',
      matchId,
      `Actualizó partido #${matchId} (estado: ${updated.status}).`,
    );

    res.json(await buildBootstrap(updated.tournamentId));
  } catch (error) {
    console.error('Update match error:', error);
    res.status(500).json({ error: 'Error al actualizar el partido.' });
  }
});

app.delete('/api/admin/matches/:id', requireAdmin, async (req: AuthRequest, res) => {
  const matchId = Number(req.params.id);
  if (!Number.isFinite(matchId)) {
    res.status(400).json({ error: 'ID inválido.' });
    return;
  }
  try {
    const [existing] = await db.select().from(matches).where(eq(matches.id, matchId)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Partido no encontrado.' });
      return;
    }
    await db.delete(matches).where(eq(matches.id, matchId));
    await logAudit(
      req.admin!.username,
      'ELIMINAR_PARTIDO',
      'match',
      matchId,
      `Eliminó partido #${matchId}.`,
    );
    res.json(await buildBootstrap(existing.tournamentId));
  } catch (error) {
    console.error('Delete match error:', error);
    res.status(500).json({ error: 'Error al eliminar el partido.' });
  }
});

app.post('/api/admin/matches/:id/goals', requireAdmin, async (req: AuthRequest, res) => {
  const matchId = Number(req.params.id);
  const schema = z.object({
    teamId: z.number().int().positive(),
    scorerId: z.number().int().positive(),
    assisterId: z.number().int().positive().nullable().optional(),
    goalZone: z.enum(['upper', 'lower']).default('upper'),
    matchSecond: z.number().int().min(0).max(10000).default(0),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isFinite(matchId) || !parsed.success) {
    res.status(400).json({ error: 'Datos de gol inválidos.' });
    return;
  }
  try {
    const [m] = await db.select().from(matches).where(eq(matches.id, matchId)).limit(1);
    if (!m) {
      res.status(404).json({ error: 'Partido no encontrado.' });
      return;
    }
    const { teamId, scorerId, assisterId, goalZone, matchSecond } = parsed.data;
    if (teamId !== m.teamAId && teamId !== m.teamBId) {
      res.status(400).json({ error: 'El equipo no pertenece a este partido.' });
      return;
    }
    const finalAssisterId = assisterId && assisterId !== scorerId ? assisterId : null;

    const [ev] = await db
      .insert(matchEvents)
      .values({
        matchId,
        eventType: 'goal',
        minuteSeconds: matchSecond,
        teamId,
        playerId: scorerId,
        relatedPlayerId: finalAssisterId,
        goalZone,
        notes: goalZone === 'upper' ? 'Gol en Portería 1 (izquierda)' : 'Gol en Portería 2 (derecha)',
      })
      .returning();

    const [goalRow] = await db
      .insert(goals)
      .values({
        matchId,
        eventId: ev.id,
        teamId,
        scorerId,
        assisterId: finalAssisterId,
        goalZone,
        matchSecond,
      })
      .returning();

    if (finalAssisterId) {
      await db.insert(assists).values({
        goalId: goalRow.id,
        matchId,
        teamId,
        playerId: finalAssisterId,
      });
    }

    const newScoreA = teamId === m.teamAId ? m.scoreA + 1 : m.scoreA;
    const newScoreB = teamId === m.teamBId ? m.scoreB + 1 : m.scoreB;
    const nextStatus = m.status === 'Programado' ? 'En juego' : m.status;
    await db
      .update(matches)
      .set({ scoreA: newScoreA, scoreB: newScoreB, status: nextStatus, updatedAt: new Date() })
      .where(eq(matches.id, matchId));

    // Official rule: every goal scored by EITHER team deducts 10 seconds from active red card suspensions
    const activeSusps = await db
      .select()
      .from(suspensions)
      .where(and(eq(suspensions.matchId, matchId), eq(suspensions.isActive, true)));

    let deductedCount = 0;
    for (const s of activeSusps) {
      const elapsedSec = Math.floor((Date.now() - new Date(s.startedAt).getTime()) / 1000);
      const newDeducted = s.deductedSeconds + 10;
      const remaining = Math.max(0, s.initialSeconds - newDeducted - elapsedSec);
      await db
        .update(suspensions)
        .set({
          deductedSeconds: newDeducted,
          remainingSeconds: remaining,
          isActive: remaining > 0,
          completedAt: remaining === 0 ? new Date() : null,
        })
        .where(eq(suspensions.id, s.id));
      deductedCount += 1;
    }

    const [scorer] = await db.select().from(players).where(eq(players.id, scorerId)).limit(1);
    await logAudit(
      req.admin!.username,
      'REGISTRAR_GOL',
      'goal',
      goalRow.id,
      `Gol de ${scorer?.fullName ?? 'Jugador'} en partido #${matchId} (${newScoreA}-${newScoreB}).${deductedCount > 0 ? ` Se descontaron 10s a ${deductedCount} suspensión(es).` : ''}`,
    );

    res.status(201).json(await buildBootstrap(m.tournamentId));
  } catch (error) {
    console.error('Add goal error:', error);
    res.status(500).json({ error: 'Error al registrar el gol.' });
  }
});

app.delete('/api/admin/matches/:matchId/goals/:goalId', requireAdmin, async (req: AuthRequest, res) => {
  const matchId = Number(req.params.matchId);
  const goalId = Number(req.params.goalId);
  if (!Number.isFinite(matchId) || !Number.isFinite(goalId)) {
    res.status(400).json({ error: 'Identificadores inválidos.' });
    return;
  }
  try {
    const [g] = await db
      .select()
      .from(goals)
      .where(and(eq(goals.id, goalId), eq(goals.matchId, matchId)))
      .limit(1);
    if (!g) {
      res.status(404).json({ error: 'Gol no encontrado.' });
      return;
    }
    await db.delete(matchEvents).where(eq(matchEvents.id, g.eventId));
    const [m] = await db.select().from(matches).where(eq(matches.id, matchId)).limit(1);
    if (m) {
      const remainingGoals = await db.select().from(goals).where(eq(goals.matchId, matchId));
      const scoreA = remainingGoals.filter((rg) => rg.teamId === m.teamAId).length;
      const scoreB = remainingGoals.filter((rg) => rg.teamId === m.teamBId).length;
      await db
        .update(matches)
        .set({ scoreA, scoreB, updatedAt: new Date() })
        .where(eq(matches.id, matchId));
      await logAudit(
        req.admin!.username,
        'CORREGIR_GOL',
        'goal',
        goalId,
        `Eliminó gol #${goalId} del partido #${matchId} y recalculó marcador (${scoreA}-${scoreB}).`,
      );
      res.json(await buildBootstrap(m.tournamentId));
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete goal error:', error);
    res.status(500).json({ error: 'Error al revertir el gol.' });
  }
});

app.post('/api/admin/matches/:id/red-cards', requireAdmin, async (req: AuthRequest, res) => {
  const matchId = Number(req.params.id);
  const schema = z.object({
    teamId: z.number().int().positive(),
    playerId: z.number().int().positive(),
    reason: z.string().min(2).max(200).default('Falta grave / conducta antideportiva'),
    minuteSeconds: z.number().int().min(0).max(10000).default(0),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isFinite(matchId) || !parsed.success) {
    res.status(400).json({ error: 'Datos de tarjeta roja inválidos.' });
    return;
  }
  try {
    const [m] = await db.select().from(matches).where(eq(matches.id, matchId)).limit(1);
    if (!m) {
      res.status(404).json({ error: 'Partido no encontrado.' });
      return;
    }
    const { teamId, playerId, reason, minuteSeconds } = parsed.data;
    const [ev] = await db
      .insert(matchEvents)
      .values({
        matchId,
        eventType: 'red_card',
        minuteSeconds,
        teamId,
        playerId,
        notes: `Tarjeta roja (60s): ${reason}`,
      })
      .returning();

    const [susp] = await db
      .insert(suspensions)
      .values({
        matchId,
        eventId: ev.id,
        teamId,
        playerId,
        startedAt: new Date(),
        initialSeconds: 60,
        deductedSeconds: 0,
        remainingSeconds: 60,
        isActive: true,
        reason,
      })
      .returning();

    if (m.status === 'Programado') {
      await db.update(matches).set({ status: 'En juego', updatedAt: new Date() }).where(eq(matches.id, matchId));
    }

    const [player] = await db.select().from(players).where(eq(players.id, playerId)).limit(1);
    await logAudit(
      req.admin!.username,
      'TARJETA_ROJA',
      'suspension',
      susp.id,
      `Tarjeta roja a ${player?.fullName ?? 'Jugador'} en partido #${matchId}. Cuenta regresiva de 60s iniciada.`,
    );
    res.status(201).json(await buildBootstrap(m.tournamentId));
  } catch (error) {
    console.error('Red card error:', error);
    res.status(500).json({ error: 'Error al registrar tarjeta roja.' });
  }
});

app.patch('/api/admin/suspensions/:id', requireAdmin, async (req: AuthRequest, res) => {
  const suspId = Number(req.params.id);
  const schema = z.object({
    action: z.enum(['deduct10', 'complete', 'reset60']),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isFinite(suspId) || !parsed.success) {
    res.status(400).json({ error: 'Acción inválida.' });
    return;
  }
  try {
    const [s] = await db.select().from(suspensions).where(eq(suspensions.id, suspId)).limit(1);
    if (!s) {
      res.status(404).json({ error: 'Suspensión no encontrada.' });
      return;
    }
    const [m] = await db.select().from(matches).where(eq(matches.id, s.matchId)).limit(1);
    if (parsed.data.action === 'deduct10') {
      const elapsedSec = Math.floor((Date.now() - new Date(s.startedAt).getTime()) / 1000);
      const newDeducted = s.deductedSeconds + 10;
      const remaining = Math.max(0, s.initialSeconds - newDeducted - elapsedSec);
      await db
        .update(suspensions)
        .set({
          deductedSeconds: newDeducted,
          remainingSeconds: remaining,
          isActive: remaining > 0,
          completedAt: remaining === 0 ? new Date() : null,
        })
        .where(eq(suspensions.id, suspId));
    } else if (parsed.data.action === 'complete') {
      await db
        .update(suspensions)
        .set({ isActive: false, remainingSeconds: 0, completedAt: new Date() })
        .where(eq(suspensions.id, suspId));
    } else if (parsed.data.action === 'reset60') {
      await db
        .update(suspensions)
        .set({
          startedAt: new Date(),
          deductedSeconds: 0,
          remainingSeconds: 60,
          isActive: true,
          completedAt: null,
        })
        .where(eq(suspensions.id, suspId));
    }

    await logAudit(
      req.admin!.username,
      'AJUSTAR_SUSPENSION',
      'suspension',
      suspId,
      `Ajuste manual (${parsed.data.action}) en cronómetro #${suspId}.`,
    );
    res.json(await buildBootstrap(m?.tournamentId));
  } catch (error) {
    console.error('Update suspension error:', error);
    res.status(500).json({ error: 'Error al ajustar la suspensión.' });
  }
});

app.post('/api/admin/payments', requireAdmin, async (req: AuthRequest, res) => {
  const schema = z.object({
    registrationId: z.number().int().positive(),
    teamId: z.number().int().positive(),
    payerName: z.string().min(2).max(80),
    amountUsd: z.number().int().min(1).max(10000000),
    status: z.enum(['Pagado', 'Pendiente']).default('Pagado'),
    method: z
      .enum(['Efectivo', 'Transferencia', 'Transfermóvil', 'EnZona', 'Tarjeta', 'Zelle'])
      .default('Efectivo'),
    reference: z.string().max(80).default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Datos de pago inválidos.' });
    return;
  }
  try {
    const d = parsed.data;
    const [reg] = await db
      .select()
      .from(registrations)
      .where(eq(registrations.id, d.registrationId))
      .limit(1);
    if (!reg) {
      res.status(404).json({ error: 'Inscripción no encontrada.' });
      return;
    }
    const [created] = await db
      .insert(payments)
      .values({
        registrationId: d.registrationId,
        teamId: d.teamId,
        payerName: d.payerName.trim(),
        amountUsd: d.amountUsd,
        status: d.status,
        method: d.method,
        reference: d.reference.trim() || `RQ-${Date.now().toString().slice(-5)}`,
        paidAt: d.status === 'Pagado' ? new Date() : null,
      })
      .returning();

    await recalculateRegistrationStatus(d.registrationId);
    await logAudit(
      req.admin!.username,
      'REGISTRAR_PAGO',
      'payment',
      created.id,
      `Registró pago de ${d.amountUsd.toLocaleString('es-ES')} CUP (${d.status}) de ${d.payerName}.`,
    );
    res.status(201).json(await buildBootstrap(reg.tournamentId));
  } catch (error) {
    console.error('Create payment error:', error);
    res.status(500).json({ error: 'Error al registrar el pago.' });
  }
});

app.delete('/api/admin/payments/:id', requireAdmin, async (req: AuthRequest, res) => {
  const paymentId = Number(req.params.id);
  if (!Number.isFinite(paymentId)) {
    res.status(400).json({ error: 'ID inválido.' });
    return;
  }
  try {
    const [existing] = await db.select().from(payments).where(eq(payments.id, paymentId)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Pago no encontrado.' });
      return;
    }
    await db.delete(payments).where(eq(payments.id, paymentId));
    await recalculateRegistrationStatus(existing.registrationId);
    const [reg] = await db
      .select()
      .from(registrations)
      .where(eq(registrations.id, existing.registrationId))
      .limit(1);
    await logAudit(
      req.admin!.username,
      'ELIMINAR_PAGO',
      'payment',
      paymentId,
      `Eliminó pago de ${existing.amountUsd.toLocaleString('es-ES')} CUP de ${existing.payerName}.`,
    );
    res.json(await buildBootstrap(reg?.tournamentId));
  } catch (error) {
    console.error('Delete payment error:', error);
    res.status(500).json({ error: 'Error al eliminar el pago.' });
  }
});

const isProd = process.env.NODE_ENV === 'production';

async function start() {
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`RAQUEBOL LEAGUE server running on http://0.0.0.0:${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
