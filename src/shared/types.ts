export type MatchStatus = 'Programado' | 'En juego' | 'Finalizado' | 'Aplazado';
export type GoalZone = 'upper' | 'lower';

export interface TournamentInfo {
  id: number;
  name: string;
  slug: string;
  season: string;
  location: string;
  entryFeeTeamUsd: number;
  entryFeePlayerUsd: number;
  penaltyAttempts: number;
  redCardSeconds: number;
  goalDeductionSeconds: number;
  status: string;
  isActive: boolean;
}

export interface TournamentSettingsInfo {
  id: number;
  tournamentId: number;
  mvpWeightGoal: number;
  mvpWeightAssist: number;
  mvpWeightCleanSheet: number;
  mvpWeightWin: number;
  autoAdvanceBracket: boolean;
}

export interface PlayerRecord {
  id: number;
  teamId: number;
  firstName: string;
  lastName: string;
  fullName: string;
  photoUrl: string;
  jerseyNumber: number;
  preferredRole: string;
  isPrimary: boolean;
  bio: string;
  achievements: string[];
}

export interface TeamRecord {
  id: number;
  tournamentId: number;
  displayName: string;
  primaryPlayerName: string;
  accentColor: string;
  logoUrl: string;
  seed: number;
  isCustomName: boolean;
  players: PlayerRecord[];
}

export interface ComputedTeamStats {
  teamId: number;
  displayName: string;
  accentColor: string;
  logoUrl: string;
  seed: number;
  points: number;
  matchesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  avgGoalsFor: number;
  avgGoalsAgainst: number;
  winRate: number;
  longestWinStreak: number;
  currentRound: string;
  eliminated: boolean;
  lastResults: Array<{
    matchId: number;
    opponentName: string;
    scoreFor: number;
    scoreAgainst: number;
    outcome: 'V' | 'D' | 'E';
    roundName: string;
    leg: number;
  }>;
  nextMatchId: number | null;
}

export interface ComputedPlayerStats {
  playerId: number;
  teamId: number;
  teamName: string;
  accentColor: string;
  fullName: string;
  firstName: string;
  photoUrl: string;
  jerseyNumber: number;
  preferredRole: string;
  isPrimary: boolean;
  bio: string;
  achievements: string[];
  matchesPlayed: number;
  goals: number;
  assists: number;
  goalContributions: number;
  redCards: number;
  matchesAsGoalkeeper: number;
  goalsConcededAsGk: number;
  avgGoalsConcededAsGk: number;
  cleanSheets: number;
  wins: number;
  mvpScore: number;
  bestSingleMatchGoals: number;
}

export interface MatchEventItem {
  id: number;
  matchId: number;
  eventType: string;
  minuteSeconds: number;
  teamId: number | null;
  playerId: number | null;
  relatedPlayerId: number | null;
  goalZone: string;
  notes: string;
  createdAt: string;
}

export interface SuspensionItem {
  id: number;
  matchId: number;
  eventId: number;
  teamId: number;
  playerId: number;
  startedAt: string;
  initialSeconds: number;
  deductedSeconds: number;
  remainingSeconds: number;
  isActive: boolean;
  completedAt: string | null;
  reason: string;
}

export interface PenaltyAttempt {
  team: 'A' | 'B';
  attempt: number;
  playerId: number | null;
  scored: boolean;
}

export interface PenaltyShootoutItem {
  id: number;
  roundId: number;
  teamAId: number;
  teamBId: number;
  scoreA: number;
  scoreB: number;
  winnerTeamId: number | null;
  attempts: PenaltyAttempt[];
}

export interface MatchItem {
  id: number;
  tournamentId: number;
  roundId: number;
  roundName: string;
  roundKey: string;
  leg: number;
  scheduledAt: string;
  status: MatchStatus;
  teamAId: number | null;
  teamBId: number | null;
  scoreA: number;
  scoreB: number;
  goalkeeperAId: number | null;
  goalkeeperBId: number | null;
  refereeName: string;
  notes: string;
  events: MatchEventItem[];
  suspensions: SuspensionItem[];
  goals: Array<{
    id: number;
    eventId: number;
    teamId: number;
    scorerId: number;
    assisterId: number | null;
    goalZone: GoalZone;
    matchSecond: number;
    createdAt: string;
  }>;
}

export interface BracketRoundItem {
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
  leg1: MatchItem | null;
  leg2: MatchItem | null;
  aggregateA: number;
  aggregateB: number;
  isTieCompleted: boolean;
  needsPenalty: boolean;
  penaltyShootout: PenaltyShootoutItem | null;
}

export interface TournamentRecordItem {
  id: string;
  title: string;
  value: string;
  holder: string;
  context: string;
}

export interface PaymentItem {
  id: number;
  registrationId: number;
  teamId: number;
  payerName: string;
  amountUsd: number;
  status: string;
  method: string;
  reference: string;
  paidAt: string | null;
  createdAt: string;
}

export interface RegistrationSummaryItem {
  id: number;
  tournamentId: number;
  teamId: number;
  teamName: string;
  accentColor: string;
  teamFeeUsd: number;
  playerAFeeUsd: number;
  playerBFeeUsd: number;
  paidUsd: number;
  outstandingUsd: number;
  status: string;
  notes: string;
  payments: PaymentItem[];
}

export interface AuditLogItem {
  id: number;
  adminEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface BootstrapPayload {
  tournaments: TournamentInfo[];
  activeTournament: TournamentInfo;
  settings: TournamentSettingsInfo;
  teams: TeamRecord[];
  players: PlayerRecord[];
  rounds: BracketRoundItem[];
  matches: MatchItem[];
  activeSuspensions: SuspensionItem[];
  teamStats: ComputedTeamStats[];
  playerStats: ComputedPlayerStats[];
  records: TournamentRecordItem[];
  registrations: RegistrationSummaryItem[];
  finance: {
    totalExpectedUsd: number;
    totalCollectedUsd: number;
    totalOutstandingUsd: number;
    paidTeamsCount: number;
    totalTeamsCount: number;
  };
  auditLogs: AuditLogItem[];
  summary: {
    teamsCount: number;
    playersCount: number;
    currentRound: string;
    totalGoals: number;
    completedMatches: number;
    liveMatches: number;
    nextMatch: MatchItem | null;
    latestMatch: MatchItem | null;
    leader: ComputedTeamStats | null;
    topScorer: ComputedPlayerStats | null;
    topAssister: ComputedPlayerStats | null;
    bestGoalkeeper: ComputedPlayerStats | null;
    mvp: ComputedPlayerStats | null;
  };
}
