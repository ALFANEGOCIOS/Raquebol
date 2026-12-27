import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  administrators,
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
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = runSeed().catch((err) => {
    seedPromise = null;
    throw err;
  });
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const existing = await db.select({ id: tournaments.id }).from(tournaments).limit(1);
  if (existing.length > 0) return;

  // Create clean active League with 6 jornadas and NO sample teams/players/goals
  const [league] = await db
    .insert(tournaments)
    .values({
      name: 'RAQUEBOL LEAGUE · Temporada 1',
      slug: 'raquebol-league-temporada-1',
      season: 'Temporada 1',
      location: 'Cancha Central de Concreto',
      entryFeeTeamUsd: 100,
      entryFeePlayerUsd: 50,
      penaltyAttempts: 3,
      redCardSeconds: 60,
      goalDeductionSeconds: 10,
      status: 'En curso',
      isActive: true,
    })
    .returning();

  await db.insert(tournamentSettings).values({
    tournamentId: league.id,
    mvpWeightGoal: 4,
    mvpWeightAssist: 2.5,
    mvpWeightCleanSheet: 3,
    mvpWeightWin: 2,
    autoAdvanceBracket: false,
  });

  for (let j = 1; j <= 6; j++) {
    await db.insert(knockoutRounds).values({
      tournamentId: league.id,
      roundKey: `jornada-${j}`,
      roundName: `Jornada ${j}`,
      roundOrder: j,
      matchupSlot: 1,
      teamAId: null,
      teamBId: null,
      winnerTeamId: null,
      resolvedByPenalty: false,
    });
  }

  void eq;
  void assists;
  void auditLogs;
  void goals;
  void matches;
  void matchEvents;
  void payments;
  void penaltyShootouts;
  void players;
  void registrations;
  void suspensions;
  void teams;
  void administrators;
}
