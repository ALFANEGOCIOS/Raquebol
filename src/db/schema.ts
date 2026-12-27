import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  doublePrecision,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  photoUrl: text('photo_url').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const administrators = pgTable('administrators', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  username: text('username').notNull().unique().default(''),
  passwordHash: text('password_hash').notNull().default(''),
  displayName: text('display_name').notNull().default('Administrador'),
  role: text('role').notNull().default('admin'), // 'superadmin' | 'admin'
  addedBy: text('added_by').notNull().default('sistema'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const tournaments = pgTable('tournaments', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  season: text('season').notNull().default('2027'),
  location: text('location').notNull().default('Cancha Central Urbana'),
  entryFeeTeamUsd: integer('entry_fee_team_usd').notNull().default(100),
  entryFeePlayerUsd: integer('entry_fee_player_usd').notNull().default(50),
  penaltyAttempts: integer('penalty_attempts').notNull().default(3),
  redCardSeconds: integer('red_card_seconds').notNull().default(60),
  goalDeductionSeconds: integer('goal_deduction_seconds').notNull().default(10),
  status: text('status').notNull().default('En curso'), // 'Próximo' | 'En curso' | 'Finalizado'
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const teams = pgTable('teams', {
  id: serial('id').primaryKey(),
  tournamentId: integer('tournament_id')
    .references(() => tournaments.id, { onDelete: 'cascade' })
    .notNull(),
  displayName: text('display_name').notNull(),
  primaryPlayerName: text('primary_player_name').notNull(),
  accentColor: text('accent_color').notNull().default('#B6FF32'),
  logoUrl: text('logo_url').notNull().default(''),
  seed: integer('seed').notNull().default(1),
  isCustomName: boolean('is_custom_name').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const players = pgTable('players', {
  id: serial('id').primaryKey(),
  teamId: integer('team_id')
    .references(() => teams.id, { onDelete: 'cascade' })
    .notNull(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  fullName: text('full_name').notNull(),
  photoUrl: text('photo_url').notNull().default(''),
  jerseyNumber: integer('jersey_number').notNull().default(1),
  preferredRole: text('preferred_role').notNull().default('Ofensivo'), // 'Ofensivo' | 'Defensivo' | 'Mixto'
  isPrimary: boolean('is_primary').notNull().default(false),
  bio: text('bio').notNull().default(''),
  achievementsJson: text('achievements_json').notNull().default('[]'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const knockoutRounds = pgTable('knockout_rounds', {
  id: serial('id').primaryKey(),
  tournamentId: integer('tournament_id')
    .references(() => tournaments.id, { onDelete: 'cascade' })
    .notNull(),
  roundKey: text('round_key').notNull(), // 'octavos' | 'cuartos' | 'semifinales' | 'final'
  roundName: text('round_name').notNull(),
  roundOrder: integer('round_order').notNull().default(1),
  matchupSlot: integer('matchup_slot').notNull().default(1),
  teamAId: integer('team_a_id').references(() => teams.id, { onDelete: 'set null' }),
  teamBId: integer('team_b_id').references(() => teams.id, { onDelete: 'set null' }),
  winnerTeamId: integer('winner_team_id').references(() => teams.id, { onDelete: 'set null' }),
  resolvedByPenalty: boolean('resolved_by_penalty').notNull().default(false),
  nextRoundId: integer('next_round_id'),
  nextRoundSide: text('next_round_side'), // 'A' | 'B'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const matches = pgTable('matches', {
  id: serial('id').primaryKey(),
  tournamentId: integer('tournament_id')
    .references(() => tournaments.id, { onDelete: 'cascade' })
    .notNull(),
  roundId: integer('round_id')
    .references(() => knockoutRounds.id, { onDelete: 'cascade' })
    .notNull(),
  leg: integer('leg').notNull().default(1), // 1 = Ida, 2 = Vuelta
  scheduledAt: timestamp('scheduled_at').notNull(),
  status: text('status').notNull().default('Programado'), // 'Programado' | 'En juego' | 'Finalizado' | 'Aplazado'
  teamAId: integer('team_a_id').references(() => teams.id, { onDelete: 'set null' }),
  teamBId: integer('team_b_id').references(() => teams.id, { onDelete: 'set null' }),
  scoreA: integer('score_a').notNull().default(0),
  scoreB: integer('score_b').notNull().default(0),
  goalkeeperAId: integer('goalkeeper_a_id').references(() => players.id, { onDelete: 'set null' }),
  goalkeeperBId: integer('goalkeeper_b_id').references(() => players.id, { onDelete: 'set null' }),
  refereeName: text('referee_name').notNull().default('Árbitro Oficial'),
  notes: text('notes').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const matchEvents = pgTable('match_events', {
  id: serial('id').primaryKey(),
  matchId: integer('match_id')
    .references(() => matches.id, { onDelete: 'cascade' })
    .notNull(),
  eventType: text('event_type').notNull(), // 'goal' | 'red_card' | 'penalty_goal' | 'penalty_miss' | 'kickoff' | 'status_change'
  minuteSeconds: integer('minute_seconds').notNull().default(0),
  teamId: integer('team_id').references(() => teams.id, { onDelete: 'set null' }),
  playerId: integer('player_id').references(() => players.id, { onDelete: 'set null' }),
  relatedPlayerId: integer('related_player_id').references(() => players.id, { onDelete: 'set null' }),
  goalZone: text('goal_zone').notNull().default('upper'), // 'upper' | 'lower'
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const goals = pgTable('goals', {
  id: serial('id').primaryKey(),
  matchId: integer('match_id')
    .references(() => matches.id, { onDelete: 'cascade' })
    .notNull(),
  eventId: integer('event_id')
    .references(() => matchEvents.id, { onDelete: 'cascade' })
    .notNull(),
  teamId: integer('team_id')
    .references(() => teams.id, { onDelete: 'cascade' })
    .notNull(),
  scorerId: integer('scorer_id')
    .references(() => players.id, { onDelete: 'cascade' })
    .notNull(),
  assisterId: integer('assister_id').references(() => players.id, { onDelete: 'set null' }),
  goalZone: text('goal_zone').notNull().default('upper'), // 'upper' | 'lower'
  matchSecond: integer('match_second').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const assists = pgTable('assists', {
  id: serial('id').primaryKey(),
  goalId: integer('goal_id')
    .references(() => goals.id, { onDelete: 'cascade' })
    .notNull(),
  matchId: integer('match_id')
    .references(() => matches.id, { onDelete: 'cascade' })
    .notNull(),
  teamId: integer('team_id')
    .references(() => teams.id, { onDelete: 'cascade' })
    .notNull(),
  playerId: integer('player_id')
    .references(() => players.id, { onDelete: 'cascade' })
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const suspensions = pgTable('suspensions', {
  id: serial('id').primaryKey(),
  matchId: integer('match_id')
    .references(() => matches.id, { onDelete: 'cascade' })
    .notNull(),
  eventId: integer('event_id')
    .references(() => matchEvents.id, { onDelete: 'cascade' })
    .notNull(),
  teamId: integer('team_id')
    .references(() => teams.id, { onDelete: 'cascade' })
    .notNull(),
  playerId: integer('player_id')
    .references(() => players.id, { onDelete: 'cascade' })
    .notNull(),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  initialSeconds: integer('initial_seconds').notNull().default(60),
  deductedSeconds: integer('deducted_seconds').notNull().default(0),
  remainingSeconds: integer('remaining_seconds').notNull().default(60),
  isActive: boolean('is_active').notNull().default(true),
  completedAt: timestamp('completed_at'),
  reason: text('reason').notNull().default('Conducta antideportiva'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const penaltyShootouts = pgTable('penalty_shootouts', {
  id: serial('id').primaryKey(),
  roundId: integer('round_id')
    .references(() => knockoutRounds.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  teamAId: integer('team_a_id')
    .references(() => teams.id, { onDelete: 'cascade' })
    .notNull(),
  teamBId: integer('team_b_id')
    .references(() => teams.id, { onDelete: 'cascade' })
    .notNull(),
  scoreA: integer('score_a').notNull().default(0),
  scoreB: integer('score_b').notNull().default(0),
  winnerTeamId: integer('winner_team_id').references(() => teams.id, { onDelete: 'set null' }),
  attemptsJson: text('attempts_json').notNull().default('[]'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const registrations = pgTable('registrations', {
  id: serial('id').primaryKey(),
  tournamentId: integer('tournament_id')
    .references(() => tournaments.id, { onDelete: 'cascade' })
    .notNull(),
  teamId: integer('team_id')
    .references(() => teams.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  teamFeeUsd: integer('team_fee_usd').notNull().default(100),
  playerAFeeUsd: integer('player_a_fee_usd').notNull().default(50),
  playerBFeeUsd: integer('player_b_fee_usd').notNull().default(50),
  status: text('status').notNull().default('Pendiente'), // 'Pagado' | 'Parcial' | 'Pendiente'
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  registrationId: integer('registration_id')
    .references(() => registrations.id, { onDelete: 'cascade' })
    .notNull(),
  teamId: integer('team_id')
    .references(() => teams.id, { onDelete: 'cascade' })
    .notNull(),
  payerName: text('payer_name').notNull(),
  amountUsd: integer('amount_usd').notNull().default(50),
  status: text('status').notNull().default('Pagado'), // 'Pagado' | 'Pendiente'
  method: text('method').notNull().default('Efectivo'), // 'Efectivo' | 'Transferencia' | 'Tarjeta' | 'Zelle'
  reference: text('reference').notNull().default(''),
  paidAt: timestamp('paid_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const tournamentSettings = pgTable('tournament_settings', {
  id: serial('id').primaryKey(),
  tournamentId: integer('tournament_id')
    .references(() => tournaments.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  mvpWeightGoal: doublePrecision('mvp_weight_goal').notNull().default(4),
  mvpWeightAssist: doublePrecision('mvp_weight_assist').notNull().default(2.5),
  mvpWeightCleanSheet: doublePrecision('mvp_weight_clean_sheet').notNull().default(3),
  mvpWeightWin: doublePrecision('mvp_weight_win').notNull().default(2),
  autoAdvanceBracket: boolean('auto_advance_bracket').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  adminEmail: text('admin_email').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull().default(''),
  summary: text('summary').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
