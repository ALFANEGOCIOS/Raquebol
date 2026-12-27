import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Calendar, Clock, Shield, AlertOctagon, Target, User } from 'lucide-react';
import type { MatchItem, MatchStatus, PlayerRecord, TeamRecord } from '../shared/types.ts';
import { AnimatedCounter, PlayerAvatar, SuspensionCountdown, TeamLogo } from './MotionSystem.tsx';
import { RaquebolField } from './RaquebolField.tsx';

interface MatchesViewProps {
  matches: MatchItem[];
  teams: TeamRecord[];
  players: PlayerRecord[];
  selectedMatchId: number | null;
  onSelectMatch: (matchId: number | null) => void;
}

const STATUS_FILTERS: Array<'Todos' | MatchStatus> = [
  'Todos',
  'En juego',
  'Programado',
  'Finalizado',
  'Aplazado',
];

function formatDateTimeEs(iso: string) {
  const d = new Date(iso);
  return {
    date: d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }),
    time: d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
  };
}

function formatMatchClock(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MatchesView: React.FC<MatchesViewProps> = ({
  matches,
  teams,
  players,
  selectedMatchId,
  onSelectMatch,
}) => {
  const [filter, setFilter] = useState<'Todos' | MatchStatus>('Todos');
  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const playerMap = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);

  const selectedMatch = selectedMatchId ? matches.find((m) => m.id === selectedMatchId) ?? null : null;

  const filteredMatches = useMemo(() => {
    const list = filter === 'Todos' ? matches : matches.filter((m) => m.status === filter);
    return list.slice().sort((a, b) => {
      const rank = (s: MatchStatus) => (s === 'En juego' ? 0 : s === 'Programado' ? 1 : s === 'Finalizado' ? 2 : 3);
      return rank(a.status) - rank(b.status) || new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime();
    });
  }, [matches, filter]);

  // Match Detail View
  if (selectedMatch) {
    const teamA = selectedMatch.teamAId ? teamMap.get(selectedMatch.teamAId) ?? null : null;
    const teamB = selectedMatch.teamBId ? teamMap.get(selectedMatch.teamBId) ?? null : null;
    const dt = formatDateTimeEs(selectedMatch.scheduledAt);
    const gkA = selectedMatch.goalkeeperAId ? playerMap.get(selectedMatch.goalkeeperAId) : null;
    const gkB = selectedMatch.goalkeeperBId ? playerMap.get(selectedMatch.goalkeeperBId) : null;

    return (
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
        <button
          type="button"
          onClick={() => onSelectMatch(null)}
          className="inline-flex items-center gap-2 text-sm text-[#8993A4] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al centro de partidos
        </button>

        {/* Broadcast Scoreboard Header */}
        <div className="rounded-2xl bg-[#141923] border border-white/10 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#8993A4] pb-5 border-b border-white/[0.08]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-white font-semibold">{selectedMatch.roundName}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedMatch.status}</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {dt.date}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {dt.time}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-6 py-8">
            {/* Team A */}
            <div className="flex flex-col items-center text-center gap-3">
              <div className="flex items-center gap-3">
                <TeamLogo
                  name={teamA?.displayName ?? 'TBD'}
                  logoUrl={teamA?.logoUrl}
                  accentColor={teamA?.accentColor}
                  size="lg"
                />
                <div className="flex items-center -space-x-3">
                  {(teamA?.players ?? []).map((p) => (
                    <PlayerAvatar
                      key={p.id}
                      name={p.fullName}
                      photoUrl={p.photoUrl}
                      accentColor={teamA?.accentColor}
                      jerseyNumber={p.jerseyNumber}
                      size="md"
                    />
                  ))}
                </div>
              </div>
              <div>
                <h3 className="font-display font-bold text-2xl sm:text-3xl text-white">
                  {teamA?.displayName ?? 'Por definir'}
                </h3>
                <p className="text-xs text-[#8993A4] mt-1">
                  {teamA?.players.map((p) => p.fullName).join(' · ') ?? 'Sin jugadores asignados'}
                </p>
                {gkA && (
                  <p className="text-xs text-[#B6FF32] mt-1.5">Portero: {gkA.fullName}</p>
                )}
              </div>
            </div>

            {/* Score */}
            <div className="flex flex-col items-center justify-center">
              <div className="flex items-center gap-5">
                <AnimatedCounter
                  value={selectedMatch.scoreA}
                  className="font-display font-extrabold text-6xl sm:text-7xl text-[#B6FF32]"
                />
                <span className="text-3xl text-[#8993A4] font-display">–</span>
                <AnimatedCounter
                  value={selectedMatch.scoreB}
                  className="font-display font-extrabold text-6xl sm:text-7xl text-[#00D9FF]"
                />
              </div>
              <span className="text-xs text-[#8993A4] mt-2">
                Árbitro: {selectedMatch.refereeName}
              </span>
              {selectedMatch.notes && (
                <p className="text-xs text-center text-[#8993A4] mt-2 max-w-xs">{selectedMatch.notes}</p>
              )}
            </div>

            {/* Team B */}
            <div className="flex flex-col items-center text-center gap-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center -space-x-3">
                  {(teamB?.players ?? []).map((p) => (
                    <PlayerAvatar
                      key={p.id}
                      name={p.fullName}
                      photoUrl={p.photoUrl}
                      accentColor={teamB?.accentColor}
                      jerseyNumber={p.jerseyNumber}
                      size="md"
                    />
                  ))}
                </div>
                <TeamLogo
                  name={teamB?.displayName ?? 'TBD'}
                  logoUrl={teamB?.logoUrl}
                  accentColor={teamB?.accentColor}
                  size="lg"
                />
              </div>
              <div>
                <h3 className="font-display font-bold text-2xl sm:text-3xl text-white">
                  {teamB?.displayName ?? 'Por definir'}
                </h3>
                <p className="text-xs text-[#8993A4] mt-1">
                  {teamB?.players.map((p) => p.fullName).join(' · ') ?? 'Sin jugadores asignados'}
                </p>
                {gkB && (
                  <p className="text-xs text-[#00D9FF] mt-1.5">Portero: {gkB.fullName}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Active or Historical Suspensions */}
        {selectedMatch.suspensions.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-display font-bold text-2xl text-white flex items-center gap-2">
              <AlertOctagon className="w-5 h-5 text-[#FF4757]" />
              Cronómetro de Tarjetas Rojas
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {selectedMatch.suspensions.map((s) => (
                <SuspensionCountdown
                  key={s.id}
                  startedAt={s.startedAt}
                  initialSeconds={s.initialSeconds}
                  deductedSeconds={s.deductedSeconds}
                  isActive={s.isActive}
                  playerName={playerMap.get(s.playerId)?.fullName ?? 'Jugador'}
                  reason={s.reason}
                />
              ))}
            </div>
          </div>
        )}

        {/* Interactive Playing Field Visualization for this Match */}
        <RaquebolField teamA={teamA} teamB={teamB} match={selectedMatch} interactiveDemo />

        {/* Event & Goal Timeline */}
        <div className="rounded-2xl bg-[#141923] border border-white/10 p-6">
          <h4 className="font-display font-bold text-2xl text-white mb-5">
            Línea de Tiempo del Partido
          </h4>
          {selectedMatch.events.length === 0 ? (
            <p className="text-sm text-[#8993A4] py-6 text-center">
              Aún no se han registrado goles ni incidencias oficiales en este partido.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {selectedMatch.events.map((ev) => {
                const actor = ev.playerId ? playerMap.get(ev.playerId) : null;
                const related = ev.relatedPlayerId ? playerMap.get(ev.relatedPlayerId) : null;
                const tm = ev.teamId ? teamMap.get(ev.teamId) : null;
                const isRed = ev.eventType === 'red_card';
                return (
                  <div key={ev.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="font-mono-num text-xs text-[#8993A4] w-12 shrink-0">
                        {formatMatchClock(ev.minuteSeconds)}
                      </span>
                      <div
                        className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center ${
                          isRed
                            ? 'bg-[#FF4757]/15 text-[#FF4757]'
                            : 'bg-[#B6FF32]/15 text-[#B6FF32]'
                        }`}
                      >
                        {isRed ? <AlertOctagon className="w-4 h-4" /> : <Target className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">
                          {isRed ? 'Tarjeta roja (60s)' : 'Gol'} · {actor?.fullName ?? 'Jugador'}
                        </div>
                        <div className="text-xs text-[#8993A4] truncate">
                          {tm?.displayName ?? 'Equipo'}
                          {related ? ` · Asistencia: ${related.fullName}` : ''}
                          {!isRed ? ` · ${ev.goalZone === 'lower' ? 'Portería 2 (Derecha)' : 'Portería 1 (Izquierda)'}` : ''}
                        </div>
                      </div>
                    </div>
                    <span
                      className="text-xs font-medium shrink-0"
                      style={{ color: isRed ? '#FF4757' : tm?.accentColor ?? '#B6FF32' }}
                    >
                      {isRed ? 'Expulsión' : '+1'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  // Match Center List View
  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#00D9FF] tracking-wide">Transmisión oficial</p>
          <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-white tracking-tight mt-1">
            Centro de Partidos
          </h2>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#141923] border border-white/10">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                filter === s
                  ? 'bg-[#B6FF32] text-[#090B10]'
                  : 'text-[#8993A4] hover:text-white'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {filteredMatches.length === 0 ? (
        <div className="rounded-2xl bg-[#141923] border border-dashed border-white/15 p-12 text-center">
          <Calendar className="w-8 h-8 text-[#8993A4] mx-auto mb-3" />
          <h3 className="font-display font-bold text-2xl text-white">
            {matches.length === 0 ? 'Sin partidos programados aún' : 'No hay partidos en este estado'}
          </h3>
          <p className="text-sm text-[#8993A4] mt-2 max-w-md mx-auto">
            {matches.length === 0
              ? 'Cuando el administrador inscriba los equipos y genere el calendario de las 6 jornadas, los partidos aparecerán aquí.'
              : 'Prueba con otro filtro para consultar los demás encuentros de la liga.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <AnimatePresence mode="popLayout">
            {filteredMatches.map((m) => {
              const teamA = m.teamAId ? teamMap.get(m.teamAId) : undefined;
              const teamB = m.teamBId ? teamMap.get(m.teamBId) : undefined;
              const dt = formatDateTimeEs(m.scheduledAt);
              const isLive = m.status === 'En juego';
              const isDone = m.status === 'Finalizado';

              return (
                <motion.button
                  key={m.id}
                  layout
                  type="button"
                  onClick={() => onSelectMatch(m.id)}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  whileHover={{ y: -2 }}
                  className={`text-left w-full rounded-2xl bg-[#141923] border p-5 transition-colors cursor-pointer ${
                    isLive
                      ? 'border-[#B6FF32]/50'
                      : 'border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#8993A4] pb-3.5 border-b border-white/[0.06]">
                    <span className="truncate">{m.roundName}</span>
                    <span
                      className={`font-semibold shrink-0 ${
                        isLive
                          ? 'text-[#B6FF32]'
                          : isDone
                            ? 'text-[#36E58C]'
                            : m.status === 'Aplazado'
                              ? 'text-[#FF4757]'
                              : 'text-[#00D9FF]'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-11 items-center gap-2 py-5">
                    <div className="col-span-4 flex flex-col items-start gap-2 min-w-0">
                      {teamA ? (
                        <TeamLogo
                          name={teamA.displayName}
                          logoUrl={teamA.logoUrl}
                          accentColor={teamA.accentColor}
                          size="md"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-white/5 border border-dashed border-white/15 flex items-center justify-center text-[#8993A4]">
                          <User className="w-5 h-5" />
                        </div>
                      )}
                      <div className="text-sm font-semibold text-white truncate w-full">
                        {teamA?.displayName ?? 'Por definir'}
                      </div>
                    </div>

                    <div className="col-span-3 flex flex-col items-center justify-center">
                      {m.status === 'Programado' ? (
                        <span className="font-display font-bold text-2xl text-[#8993A4]">VS</span>
                      ) : (
                        <div className="flex items-center gap-2 font-mono-num font-bold text-3xl text-white">
                          <span className={m.scoreA > m.scoreB && isDone ? 'text-[#B6FF32]' : ''}>
                            {m.scoreA}
                          </span>
                          <span className="text-base text-[#8993A4]">–</span>
                          <span className={m.scoreB > m.scoreA && isDone ? 'text-[#00D9FF]' : ''}>
                            {m.scoreB}
                          </span>
                        </div>
                      )}
                      <span className="text-[11px] text-[#8993A4] mt-1 font-mono-num">{dt.time}</span>
                    </div>

                    <div className="col-span-4 flex flex-col items-end gap-2 min-w-0 text-right">
                      {teamB ? (
                        <TeamLogo
                          name={teamB.displayName}
                          logoUrl={teamB.logoUrl}
                          accentColor={teamB.accentColor}
                          size="md"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-white/5 border border-dashed border-white/15 flex items-center justify-center text-[#8993A4]">
                          <User className="w-5 h-5" />
                        </div>
                      )}
                      <div className="text-sm font-semibold text-white truncate w-full">
                        {teamB?.displayName ?? 'Por definir'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#8993A4] pt-3 border-t border-white/[0.06]">
                    <span>{dt.date}</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5" />
                      {m.refereeName}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};
