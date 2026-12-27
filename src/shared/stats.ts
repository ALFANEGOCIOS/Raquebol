import type {
  BracketRoundItem,
  ComputedPlayerStats,
  ComputedTeamStats,
  MatchItem,
  PenaltyShootoutItem,
  PlayerRecord,
  TeamRecord,
  TournamentRecordItem,
  TournamentSettingsInfo,
} from './types.ts';

export function computeTournamentAnalytics(params: {
  teams: TeamRecord[];
  players: PlayerRecord[];
  rounds: Array<{
    id: number;
    tournamentId: number;
    roundKey: string;
    roundName: string;
    roundOrder: number;
    matchupSlot: number;
    teamAId: number | null;
    teamBId: number | null;
    winnerTeamId: number | null;
    resolvedByPenalty: boolean;
    nextRoundId: number | null;
    nextRoundSide: string | null;
  }>;
  matches: MatchItem[];
  shootouts: PenaltyShootoutItem[];
  settings: TournamentSettingsInfo;
}): {
  bracketRounds: BracketRoundItem[];
  teamStats: ComputedTeamStats[];
  playerStats: ComputedPlayerStats[];
  records: TournamentRecordItem[];
  currentRound: string;
} {
  const { teams, players, rounds, matches, shootouts, settings } = params;
  const teamMap = new Map<number, TeamRecord>(teams.map((t) => [t.id, t]));
  const shootoutByRound = new Map<number, PenaltyShootoutItem>(shootouts.map((s) => [s.roundId, s]));

  // League jornadas (1..6)
  const bracketRounds: BracketRoundItem[] = rounds
    .slice()
    .sort((a, b) => a.roundOrder - b.roundOrder || a.matchupSlot - b.matchupSlot)
    .map((r) => {
      const rMatches = matches.filter((m) => m.roundId === r.id);
      const leg1 = rMatches[0] ?? null;
      const leg2 = rMatches[1] ?? null;
      return {
        ...r,
        leg1,
        leg2,
        aggregateA: 0,
        aggregateB: 0,
        isTieCompleted: rMatches.length > 0 && rMatches.every((m) => m.status === 'Finalizado'),
        needsPenalty: false,
        penaltyShootout: shootoutByRound.get(r.id) ?? null,
      };
    });

  // Determine current active jornada
  let currentRound = 'Jornada 1 de 6';
  for (const r of bracketRounds) {
    const rMatches = matches.filter((m) => m.roundId === r.id);
    if (rMatches.length === 0 || rMatches.some((m) => m.status !== 'Finalizado')) {
      currentRound = `${r.roundName} de 6`;
      break;
    }
    currentRound = `${r.roundName} de 6`;
  }

  // Team standings accumulator (3 pts win, 1 pt draw, 0 pts loss)
  const teamAcc = new Map<number, ComputedTeamStats>();
  for (const t of teams) {
    teamAcc.set(t.id, {
      teamId: t.id,
      displayName: t.displayName,
      accentColor: t.accentColor,
      logoUrl: t.logoUrl,
      seed: t.seed,
      points: 0,
      matchesPlayed: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      avgGoalsFor: 0,
      avgGoalsAgainst: 0,
      winRate: 0,
      longestWinStreak: 0,
      currentRound,
      eliminated: false,
      lastResults: [],
      nextMatchId: null,
    });
  }

  // Player stats accumulator
  const playerAcc = new Map<number, ComputedPlayerStats>();
  for (const p of players) {
    const t = teamMap.get(p.teamId);
    playerAcc.set(p.id, {
      playerId: p.id,
      teamId: p.teamId,
      teamName: t?.displayName ?? 'Sin equipo',
      accentColor: t?.accentColor ?? '#B6FF32',
      fullName: p.fullName,
      firstName: p.firstName,
      photoUrl: p.photoUrl,
      jerseyNumber: p.jerseyNumber,
      preferredRole: p.preferredRole,
      isPrimary: p.isPrimary,
      bio: p.bio,
      achievements: p.achievements,
      matchesPlayed: 0,
      goals: 0,
      assists: 0,
      goalContributions: 0,
      redCards: 0,
      matchesAsGoalkeeper: 0,
      goalsConcededAsGk: 0,
      avgGoalsConcededAsGk: 0,
      cleanSheets: 0,
      wins: 0,
      mvpScore: 0,
      bestSingleMatchGoals: 0,
    });
  }

  const sortedMatches = matches
    .slice()
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());

  const streaks = new Map<number, number>();
  let biggestWin: { diff: number; match: MatchItem; winner: string; loser: string } | null = null;
  let highestScoring: { total: number; match: MatchItem; label: string } | null = null;
  let bestSinglePlayerMatch: { goals: number; playerName: string; matchLabel: string } | null = null;

  for (const m of sortedMatches) {
    if (m.status === 'Programado' || m.status === 'Aplazado') {
      if (m.teamAId && teamAcc.has(m.teamAId) && teamAcc.get(m.teamAId)!.nextMatchId === null) {
        teamAcc.get(m.teamAId)!.nextMatchId = m.id;
      }
      if (m.teamBId && teamAcc.has(m.teamBId) && teamAcc.get(m.teamBId)!.nextMatchId === null) {
        teamAcc.get(m.teamBId)!.nextMatchId = m.id;
      }
      continue;
    }

    const teamA = m.teamAId ? teamMap.get(m.teamAId) : undefined;
    const teamB = m.teamBId ? teamMap.get(m.teamBId) : undefined;
    const isFinished = m.status === 'Finalizado';

    const matchPlayerGoals = new Map<number, number>();
    for (const g of m.goals) {
      const sp = playerAcc.get(g.scorerId);
      if (sp) {
        sp.goals += 1;
        matchPlayerGoals.set(g.scorerId, (matchPlayerGoals.get(g.scorerId) ?? 0) + 1);
      }
      if (g.assisterId) {
        const ap = playerAcc.get(g.assisterId);
        if (ap) ap.assists += 1;
      }
    }

    for (const [pid, cnt] of matchPlayerGoals.entries()) {
      const pStat = playerAcc.get(pid);
      if (pStat && cnt > pStat.bestSingleMatchGoals) {
        pStat.bestSingleMatchGoals = cnt;
      }
      if (pStat && (!bestSinglePlayerMatch || cnt > bestSinglePlayerMatch.goals)) {
        bestSinglePlayerMatch = {
          goals: cnt,
          playerName: pStat.fullName,
          matchLabel: `${teamA?.displayName ?? 'Equipo A'} ${m.scoreA}-${m.scoreB} ${teamB?.displayName ?? 'Equipo B'}`,
        };
      }
    }

    for (const s of m.suspensions) {
      const sp = playerAcc.get(s.playerId);
      if (sp) sp.redCards += 1;
    }

    if (m.teamAId && m.teamBId && teamAcc.has(m.teamAId) && teamAcc.has(m.teamBId)) {
      const stA = teamAcc.get(m.teamAId)!;
      const stB = teamAcc.get(m.teamBId)!;

      stA.goalsFor += m.scoreA;
      stA.goalsAgainst += m.scoreB;
      stB.goalsFor += m.scoreB;
      stB.goalsAgainst += m.scoreA;

      if (isFinished) {
        stA.matchesPlayed += 1;
        stB.matchesPlayed += 1;

        for (const p of [...(teamA?.players ?? []), ...(teamB?.players ?? [])]) {
          const ps = playerAcc.get(p.id);
          if (ps) ps.matchesPlayed += 1;
        }

        if (m.goalkeeperAId && playerAcc.has(m.goalkeeperAId)) {
          const gkA = playerAcc.get(m.goalkeeperAId)!;
          gkA.matchesAsGoalkeeper += 1;
          gkA.goalsConcededAsGk += m.scoreB;
          if (m.scoreB === 0) gkA.cleanSheets += 1;
        }
        if (m.goalkeeperBId && playerAcc.has(m.goalkeeperBId)) {
          const gkB = playerAcc.get(m.goalkeeperBId)!;
          gkB.matchesAsGoalkeeper += 1;
          gkB.goalsConcededAsGk += m.scoreA;
          if (m.scoreA === 0) gkB.cleanSheets += 1;
        }

        let outcomeA: 'V' | 'D' | 'E' = 'E';
        let outcomeB: 'V' | 'D' | 'E' = 'E';
        if (m.scoreA > m.scoreB) {
          stA.wins += 1;
          stA.points += 3;
          stB.losses += 1;
          outcomeA = 'V';
          outcomeB = 'D';
          streaks.set(stA.teamId, (streaks.get(stA.teamId) ?? 0) + 1);
          streaks.set(stB.teamId, 0);
          stA.longestWinStreak = Math.max(stA.longestWinStreak, streaks.get(stA.teamId)!);
          for (const p of teamA?.players ?? []) {
            const ps = playerAcc.get(p.id);
            if (ps) ps.wins += 1;
          }
        } else if (m.scoreB > m.scoreA) {
          stB.wins += 1;
          stB.points += 3;
          stA.losses += 1;
          outcomeA = 'D';
          outcomeB = 'V';
          streaks.set(stB.teamId, (streaks.get(stB.teamId) ?? 0) + 1);
          streaks.set(stA.teamId, 0);
          stB.longestWinStreak = Math.max(stB.longestWinStreak, streaks.get(stB.teamId)!);
          for (const p of teamB?.players ?? []) {
            const ps = playerAcc.get(p.id);
            if (ps) ps.wins += 1;
          }
        } else {
          stA.draws += 1;
          stA.points += 1;
          stB.draws += 1;
          stB.points += 1;
          streaks.set(stA.teamId, 0);
          streaks.set(stB.teamId, 0);
        }

        stA.lastResults.push({
          matchId: m.id,
          opponentName: teamB?.displayName ?? 'Rival',
          scoreFor: m.scoreA,
          scoreAgainst: m.scoreB,
          outcome: outcomeA,
          roundName: m.roundName,
          leg: m.leg,
        });
        stB.lastResults.push({
          matchId: m.id,
          opponentName: teamA?.displayName ?? 'Rival',
          scoreFor: m.scoreB,
          scoreAgainst: m.scoreA,
          outcome: outcomeB,
          roundName: m.roundName,
          leg: m.leg,
        });

        const diff = Math.abs(m.scoreA - m.scoreB);
        if (diff > 0 && (!biggestWin || diff > biggestWin.diff)) {
          biggestWin = {
            diff,
            match: m,
            winner: m.scoreA > m.scoreB ? teamA?.displayName ?? '' : teamB?.displayName ?? '',
            loser: m.scoreA > m.scoreB ? teamB?.displayName ?? '' : teamA?.displayName ?? '',
          };
        }
        const total = m.scoreA + m.scoreB;
        if (!highestScoring || total > highestScoring.total) {
          highestScoring = {
            total,
            match: m,
            label: `${teamA?.displayName ?? ''} ${m.scoreA}-${m.scoreB} ${teamB?.displayName ?? ''}`,
          };
        }
      }
    }
  }

  const teamStats = Array.from(teamAcc.values())
    .map((t) => ({
      ...t,
      goalDifference: t.goalsFor - t.goalsAgainst,
      avgGoalsFor: t.matchesPlayed > 0 ? Number((t.goalsFor / t.matchesPlayed).toFixed(2)) : 0,
      avgGoalsAgainst:
        t.matchesPlayed > 0 ? Number((t.goalsAgainst / t.matchesPlayed).toFixed(2)) : 0,
      winRate: t.matchesPlayed > 0 ? Math.round((t.wins / t.matchesPlayed) * 100) : 0,
    }))
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.goalDifference - a.goalDifference ||
        b.goalsFor - a.goalsFor ||
        a.displayName.localeCompare(b.displayName, 'es'),
    );

  const playerStats = Array.from(playerAcc.values())
    .map((p) => {
      const mvpScore = Number(
        (
          p.goals * settings.mvpWeightGoal +
          p.assists * settings.mvpWeightAssist +
          p.cleanSheets * settings.mvpWeightCleanSheet +
          p.wins * settings.mvpWeightWin
        ).toFixed(1),
      );
      return {
        ...p,
        goalContributions: p.goals + p.assists,
        avgGoalsConcededAsGk:
          p.matchesAsGoalkeeper > 0
            ? Number((p.goalsConcededAsGk / p.matchesAsGoalkeeper).toFixed(2))
            : 0,
        mvpScore,
      };
    })
    .sort((a, b) => b.goals - a.goals || b.assists - a.assists || b.mvpScore - a.mvpScore);

  const topTeamStreak = teamStats
    .slice()
    .sort((a, b) => b.longestWinStreak - a.longestWinStreak || b.wins - a.wins)[0];
  const topScorer = playerStats[0];

  const records: TournamentRecordItem[] = [
    {
      id: 'biggest-win',
      title: 'Mayor goleada',
      value: biggestWin ? `+${biggestWin.diff} goles` : '—',
      holder: biggestWin ? biggestWin.winner : 'Sin registros',
      context: biggestWin
        ? `${biggestWin.match.scoreA}-${biggestWin.match.scoreB} frente a ${biggestWin.loser} (${biggestWin.match.roundName})`
        : 'Se actualizará al finalizar partidos',
    },
    {
      id: 'highest-scoring',
      title: 'Partido con más goles',
      value: highestScoring ? `${highestScoring.total} goles` : '—',
      holder: highestScoring ? highestScoring.label : 'Sin registros',
      context: highestScoring ? highestScoring.match.roundName : 'Se actualizará con partidos jugados',
    },
    {
      id: 'best-player-match',
      title: 'Más goles en un partido',
      value: bestSinglePlayerMatch ? `${bestSinglePlayerMatch.goals} goles` : '—',
      holder: bestSinglePlayerMatch ? bestSinglePlayerMatch.playerName : 'Sin registros',
      context: bestSinglePlayerMatch ? bestSinglePlayerMatch.matchLabel : 'Se actualizará con goles',
    },
    {
      id: 'longest-streak',
      title: 'Racha ganadora más larga',
      value: topTeamStreak && topTeamStreak.longestWinStreak > 0 ? `${topTeamStreak.longestWinStreak} victorias` : '—',
      holder: topTeamStreak && topTeamStreak.longestWinStreak > 0 ? topTeamStreak.displayName : 'Sin registros',
      context: 'Partidos oficiales consecutivos',
    },
    {
      id: 'most-goals-tournament',
      title: 'Máximo goleador',
      value: topScorer && topScorer.goals > 0 ? `${topScorer.goals} goles` : '—',
      holder: topScorer && topScorer.goals > 0 ? topScorer.fullName : 'Sin registros',
      context: topScorer && topScorer.goals > 0 ? `${topScorer.teamName} · ${topScorer.assists} asist.` : 'Aún sin goles anotados',
    },
  ];

  return { bracketRounds, teamStats, playerStats, records, currentRound };
}

export function buildTeamDisplayName(name: string): string {
  return name.trim() || 'Equipo Sin Nombre';
}
