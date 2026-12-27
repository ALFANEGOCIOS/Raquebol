import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Award, Trophy, Shield, Target } from 'lucide-react';
import type { ComputedPlayerStats, ComputedTeamStats, MatchItem, TeamRecord } from '../shared/types.ts';
import { AnimatedCounter, PlayerAvatar, TeamLogo } from './MotionSystem.tsx';

interface TeamsPlayersViewProps {
  teams: TeamRecord[];
  teamStats: ComputedTeamStats[];
  playerStats: ComputedPlayerStats[];
  matches: MatchItem[];
  onSelectMatch: (matchId: number) => void;
}

export const TeamsPlayersView: React.FC<TeamsPlayersViewProps> = ({
  teams,
  teamStats,
  playerStats,
  matches,
  onSelectMatch,
}) => {
  const [mode, setMode] = useState<'equipos' | 'jugadores'>('equipos');
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);

  const selectedTeam = selectedTeamId ? teams.find((t) => t.id === selectedTeamId) : null;
  const selectedTeamStat = selectedTeamId
    ? teamStats.find((ts) => ts.teamId === selectedTeamId)
    : null;
  const selectedPlayer = selectedPlayerId
    ? playerStats.find((ps) => ps.playerId === selectedPlayerId)
    : null;

  // Player Profile Detail
  if (selectedPlayer) {
    return (
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
        <button
          type="button"
          onClick={() => setSelectedPlayerId(null)}
          className="inline-flex items-center gap-2 text-sm text-[#8993A4] hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver
        </button>

        <div className="rounded-2xl bg-[#141923] border border-white/10 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center gap-7">
          <PlayerAvatar
            name={selectedPlayer.fullName}
            photoUrl={selectedPlayer.photoUrl}
            accentColor={selectedPlayer.accentColor}
            jerseyNumber={selectedPlayer.jerseyNumber}
            size="xl"
          />
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-[#8993A4]">
              {selectedPlayer.teamName} · Dorsal #{selectedPlayer.jerseyNumber} · {selectedPlayer.preferredRole}
            </div>
            <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-white tracking-tight mt-1">
              {selectedPlayer.fullName}
            </h2>
            <p className="text-sm text-[#8993A4] mt-3 max-w-2xl leading-relaxed">
              {selectedPlayer.bio || 'Competidor oficial de RAQUEBOL LEAGUE.'}
            </p>
          </div>
          <div className="text-left md:text-right shrink-0">
            <div className="text-xs text-[#8993A4]">Índice JMV</div>
            <div
              className="font-display font-extrabold text-5xl mt-1"
              style={{ color: selectedPlayer.accentColor }}
            >
              {selectedPlayer.mvpScore}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Goles', value: selectedPlayer.goals, color: '#B6FF32' },
            { label: 'Asistencias', value: selectedPlayer.assists, color: '#00D9FF' },
            { label: 'Partidos jugados', value: selectedPlayer.matchesPlayed, color: '#FFFFFF' },
            { label: 'Vallas invictas', value: selectedPlayer.cleanSheets, color: '#36E58C' },
          ].map((k) => (
            <div key={k.label} className="rounded-xl bg-[#141923] border border-white/10 p-5">
              <div className="text-xs text-[#8993A4]">{k.label}</div>
              <AnimatedCounter
                value={k.value}
                className="font-display font-extrabold text-4xl mt-1 block text-white"
              />
              <div className="h-1 w-10 rounded-full mt-3" style={{ backgroundColor: k.color }} />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-[#141923] border border-white/10 p-6">
            <h3 className="font-display font-bold text-2xl text-white mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#00D9FF]" />
              Rendimiento como Portero
            </h3>
            <div className="divide-y divide-white/[0.06] text-sm">
              <div className="py-3 flex justify-between">
                <span className="text-[#8993A4]">Partidos como portero</span>
                <span className="font-mono-num text-white">{selectedPlayer.matchesAsGoalkeeper}</span>
              </div>
              <div className="py-3 flex justify-between">
                <span className="text-[#8993A4]">Goles recibidos</span>
                <span className="font-mono-num text-white">{selectedPlayer.goalsConcededAsGk}</span>
              </div>
              <div className="py-3 flex justify-between">
                <span className="text-[#8993A4]">Promedio recibido / partido</span>
                <span className="font-mono-num text-white">{selectedPlayer.avgGoalsConcededAsGk}</span>
              </div>
              <div className="py-3 flex justify-between">
                <span className="text-[#8993A4]">Mejor partido (goles)</span>
                <span className="font-mono-num text-[#B6FF32]">{selectedPlayer.bestSingleMatchGoals}</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#141923] border border-white/10 p-6">
            <h3 className="font-display font-bold text-2xl text-white mb-4 flex items-center gap-2">
              <Award className="w-5 h-5 text-[#B6FF32]" />
              Logros en la Liga
            </h3>
            {selectedPlayer.achievements.length === 0 ? (
              <p className="text-sm text-[#8993A4]">Construyendo su historial competitivo esta temporada.</p>
            ) : (
              <ul className="space-y-3">
                {selectedPlayer.achievements.map((ach, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm text-white">
                    <Trophy className="w-4 h-4 text-[#B6FF32] shrink-0" />
                    <span>{ach}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  // Team Profile Detail
  if (selectedTeam && selectedTeamStat) {
    const nextMatch = selectedTeamStat.nextMatchId
      ? matches.find((m) => m.id === selectedTeamStat.nextMatchId)
      : null;

    return (
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
        <button
          type="button"
          onClick={() => setSelectedTeamId(null)}
          className="inline-flex items-center gap-2 text-sm text-[#8993A4] hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a equipos
        </button>

        <div className="rounded-2xl bg-[#141923] border border-white/10 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <TeamLogo
              name={selectedTeam.displayName}
              logoUrl={selectedTeam.logoUrl}
              accentColor={selectedTeam.accentColor}
              size="lg"
            />
            <div>
              <div className="text-xs text-[#8993A4]">
                Orden #{selectedTeam.seed} · {selectedTeamStat.currentRound}
              </div>
              <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-white mt-1">
                {selectedTeam.displayName}
              </h2>
              <p className="text-sm text-[#8993A4] mt-2">
                Dúo oficial de 2 jugadores: {selectedTeam.players.map((p) => p.fullName).join(' y ')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6 font-mono-num">
            <div>
              <div className="text-xs text-[#8993A4]">Puntos</div>
              <div className="text-3xl font-bold text-[#00D9FF]">{selectedTeamStat.points}</div>
            </div>
            <div>
              <div className="text-xs text-[#8993A4]">Goles favor</div>
              <div className="text-3xl font-bold text-[#B6FF32]">{selectedTeamStat.goalsFor}</div>
            </div>
            <div>
              <div className="text-xs text-[#8993A4]">Goles contra</div>
              <div className="text-3xl font-bold text-[#FF4757]">{selectedTeamStat.goalsAgainst}</div>
            </div>
            <div>
              <div className="text-xs text-[#8993A4]">Balance</div>
              <div className="text-3xl font-bold text-white">
                {selectedTeamStat.goalDifference > 0 ? `+${selectedTeamStat.goalDifference}` : selectedTeamStat.goalDifference}
              </div>
            </div>
          </div>
        </div>

        {/* Duo Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {selectedTeam.players.map((p) => {
            const ps = playerStats.find((s) => s.playerId === p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPlayerId(p.id)}
                className="text-left rounded-2xl bg-[#141923] border border-white/10 hover:border-[#B6FF32]/50 p-6 flex items-center gap-5 transition-colors cursor-pointer"
              >
                <PlayerAvatar
                  name={p.fullName}
                  photoUrl={p.photoUrl}
                  accentColor={selectedTeam.accentColor}
                  jerseyNumber={p.jerseyNumber}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-[#8993A4]">
                    {p.isPrimary ? 'Jugador Principal' : 'Compañero'} · {p.preferredRole}
                  </div>
                  <div className="font-display font-bold text-2xl text-white truncate">{p.fullName}</div>
                  <div className="flex items-center gap-4 text-xs text-[#8993A4] mt-2 font-mono-num">
                    <span className="text-[#B6FF32]">{ps?.goals ?? 0} goles</span>
                    <span className="text-[#00D9FF]">{ps?.assists ?? 0} asist.</span>
                    <span>{ps?.matchesPlayed ?? 0} PJ</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Recent Results & Next Match */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 rounded-2xl bg-[#141923] border border-white/10 p-6">
            <h3 className="font-display font-bold text-2xl text-white mb-4">Resultados Recientes</h3>
            {selectedTeamStat.lastResults.length === 0 ? (
              <p className="text-sm text-[#8993A4]">Sin partidos finalizados aún.</p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {selectedTeamStat.lastResults.map((res) => (
                  <button
                    key={res.matchId}
                    type="button"
                    onClick={() => onSelectMatch(res.matchId)}
                    className="w-full py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.03] px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="text-left min-w-0">
                      <div className="text-sm font-semibold text-white truncate">
                        vs {res.opponentName}
                      </div>
                      <div className="text-xs text-[#8993A4]">{res.roundName}</div>
                    </div>
                    <div className="flex items-center gap-3 font-mono-num shrink-0">
                      <span className="text-base font-bold text-white">
                        {res.scoreFor} – {res.scoreAgainst}
                      </span>
                      <span
                        className="text-xs font-bold w-6 text-center"
                        style={{
                          color:
                            res.outcome === 'V'
                              ? '#36E58C'
                              : res.outcome === 'D'
                                ? '#FF4757'
                                : '#8993A4',
                        }}
                      >
                        {res.outcome}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-[#141923] border border-white/10 p-6 flex flex-col justify-between">
            <div>
              <h3 className="font-display font-bold text-2xl text-white mb-2">Próximo Partido</h3>
              {nextMatch ? (
                <div className="space-y-3 mt-4">
                  <div className="text-sm text-[#B6FF32] font-semibold">
                    {nextMatch.roundName}
                  </div>
                  <div className="text-xs text-[#8993A4]">
                    {new Date(nextMatch.scheduledAt).toLocaleString('es-ES', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectMatch(nextMatch.id)}
                    className="mt-2 w-full py-2.5 rounded-lg bg-[#B6FF32] text-[#090B10] font-semibold text-xs hover:brightness-105 cursor-pointer"
                  >
                    Ver previa del partido
                  </button>
                </div>
              ) : (
                <p className="text-sm text-[#8993A4] mt-3">
                  Sin próximo encuentro programado actualmente.
                </p>
              )}
            </div>
            <div className="mt-6 pt-4 border-t border-white/[0.06] text-xs text-[#8993A4] flex justify-between font-mono-num">
              <span>PJ: {selectedTeamStat.matchesPlayed}</span>
              <span>PG: {selectedTeamStat.wins}</span>
              <span>PE: {selectedTeamStat.draws}</span>
              <span>PP: {selectedTeamStat.losses}</span>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  // Directory View
  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B6FF32] tracking-wide">
            Dúos oficiales de dos jugadores
          </p>
          <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-white tracking-tight mt-1">
            {mode === 'equipos' ? 'Equipos Participantes' : 'Plantel de Jugadores'}
          </h2>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#141923] border border-white/10">
          <button
            type="button"
            onClick={() => setMode('equipos')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              mode === 'equipos' ? 'bg-[#B6FF32] text-[#090B10]' : 'text-[#8993A4] hover:text-white'
            }`}
          >
            Equipos ({teams.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('jugadores')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              mode === 'jugadores' ? 'bg-[#00D9FF] text-[#090B10]' : 'text-[#8993A4] hover:text-white'
            }`}
          >
            Jugadores ({playerStats.length})
          </button>
        </div>
      </div>

      {mode === 'equipos' ? (
        teams.length === 0 ? (
          <div className="rounded-2xl bg-[#141923] border border-dashed border-white/15 p-12 text-center">
            <Shield className="w-8 h-8 text-[#8993A4] mx-auto mb-3" />
            <h3 className="font-display font-bold text-2xl text-white">Sin equipos inscritos</h3>
            <p className="text-sm text-[#8993A4] mt-2 max-w-md mx-auto">
              Registra los equipos con su nombre propio y sus 2 jugadores desde el panel de administración.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {teams.map((t, i) => {
              const st = teamStats.find((s) => s.teamId === t.id);
              return (
                <motion.button
                  key={t.id}
                  type="button"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  whileHover={{ y: -3 }}
                  onClick={() => setSelectedTeamId(t.id)}
                  className="text-left rounded-2xl bg-[#141923] border border-white/10 hover:border-white/30 p-5 transition-colors cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <TeamLogo
                        name={t.displayName}
                        logoUrl={t.logoUrl}
                        accentColor={t.accentColor}
                        size="md"
                      />
                      <span
                        className="text-xs font-mono-num font-bold"
                        style={{ color: t.accentColor }}
                      >
                        {st?.points ?? 0} PTS
                      </span>
                    </div>

                    <h3 className="font-display font-bold text-2xl text-white leading-tight">
                      {t.displayName}
                    </h3>
                    <p className="text-xs text-[#8993A4] mt-1">
                      {t.players.map((p) => p.fullName).join(' · ')}
                    </p>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono-num">
                    <span className="text-white">
                      {st?.wins ?? 0}G · {st?.draws ?? 0}E · {st?.losses ?? 0}P
                    </span>
                    <span className="text-[#B6FF32]">{st?.goalsFor ?? 0} GF</span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )
      ) : playerStats.length === 0 ? (
        <div className="rounded-2xl bg-[#141923] border border-dashed border-white/15 p-12 text-center">
          <Target className="w-8 h-8 text-[#8993A4] mx-auto mb-3" />
          <h3 className="font-display font-bold text-2xl text-white">Sin jugadores registrados</h3>
          <p className="text-sm text-[#8993A4] mt-2 max-w-md mx-auto">
            Los jugadores aparecerán automáticamente aquí cuando el administrador inscriba los equipos en la liga.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {playerStats.map((p, i) => (
            <motion.button
              key={p.playerId}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              whileHover={{ y: -3 }}
              onClick={() => setSelectedPlayerId(p.playerId)}
              className="text-left rounded-2xl bg-[#141923] border border-white/10 hover:border-white/30 p-5 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <PlayerAvatar
                  name={p.fullName}
                  photoUrl={p.photoUrl}
                  accentColor={p.accentColor}
                  jerseyNumber={p.jerseyNumber}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="font-display font-bold text-xl text-white truncate">{p.fullName}</div>
                  <div className="text-xs text-[#8993A4] truncate">{p.teamName}</div>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono-num">
                <span className="text-[#B6FF32] inline-flex items-center gap-1">
                  <Target className="w-3.5 h-3.5" />
                  {p.goals} G
                </span>
                <span className="text-[#00D9FF]">{p.assists} A</span>
                <span className="text-white">JMV {p.mvpScore}</span>
              </div>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
};
