import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Calendar, ChevronRight } from 'lucide-react';
import type { ComputedTeamStats, MatchItem, TeamRecord } from '../shared/types.ts';
import { TeamLogo } from './MotionSystem.tsx';

interface LeagueStandingsViewProps {
  teamStats: ComputedTeamStats[];
  teams: TeamRecord[];
  matches: MatchItem[];
  onSelectMatch: (match: MatchItem) => void;
}

export const LeagueStandingsView: React.FC<LeagueStandingsViewProps> = ({
  teamStats,
  teams,
  matches,
  onSelectMatch,
}) => {
  const [jornada, setJornada] = useState<number>(1);
  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const jornadaMatches = useMemo(
    () =>
      matches
        .filter((m) => m.roundKey === `jornada-${jornada}` || m.roundName === `Jornada ${jornada}`)
        .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()),
    [matches, jornada],
  );

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B6FF32] tracking-wide">
            Formato oficial · Liga de 6 jornadas
          </p>
          <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-white tracking-tight mt-1">
            Tabla de Posiciones y Jornadas
          </h2>
          <p className="text-sm text-[#8993A4] mt-2 max-w-2xl">
            Victoria: 3 puntos · Empate: 1 punto · Derrota: 0 puntos. Desempate por diferencia de goles y goles a favor.
          </p>
        </div>
        <div className="text-xs text-[#8993A4]">
          {teams.length} {teams.length === 1 ? 'equipo inscrito' : 'equipos inscritos'} · 6 jornadas
        </div>
      </div>

      {/* Standings Table */}
      <div className="rounded-2xl bg-[#141923] border border-white/10 overflow-hidden">
        {teamStats.length === 0 ? (
          <div className="p-12 text-center">
            <Trophy className="w-10 h-10 text-[#8993A4] mx-auto mb-3" />
            <h3 className="font-display text-2xl font-bold text-white">
              La tabla está lista para comenzar
            </h3>
            <p className="text-sm text-[#8993A4] mt-1.5 max-w-md mx-auto">
              Aún no hay equipos inscritos en la liga. Ingresa al panel de administración para registrar los equipos con sus nombres propios y sus dos jugadores.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#0E131D] border-b border-white/10 text-xs text-[#8993A4]">
                <tr>
                  <th className="py-3.5 px-4">#</th>
                  <th className="py-3.5 px-4">Equipo</th>
                  <th className="py-3.5 px-4 text-right">PJ</th>
                  <th className="py-3.5 px-4 text-right">PG</th>
                  <th className="py-3.5 px-4 text-right">PE</th>
                  <th className="py-3.5 px-4 text-right">PP</th>
                  <th className="py-3.5 px-4 text-right">GF</th>
                  <th className="py-3.5 px-4 text-right">GC</th>
                  <th className="py-3.5 px-4 text-right">DG</th>
                  <th className="py-3.5 px-4 text-right text-[#B6FF32]">PTS</th>
                  <th className="py-3.5 px-4 text-center">Forma</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono-num">
                {teamStats.map((t, idx) => (
                  <motion.tr
                    key={t.teamId}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    className={`hover:bg-white/[0.03] ${idx === 0 ? 'bg-[#B6FF32]/[0.04]' : ''}`}
                  >
                    <td className={`py-3.5 px-4 font-bold ${idx === 0 ? 'text-[#B6FF32]' : 'text-[#8993A4]'}`}>
                      {idx + 1}
                    </td>
                    <td className="py-3.5 px-4 font-sans">
                      <div className="flex items-center gap-3">
                        <TeamLogo
                          name={t.displayName}
                          logoUrl={t.logoUrl}
                          accentColor={t.accentColor}
                          size="xs"
                        />
                        <span className="font-semibold text-white whitespace-nowrap">{t.displayName}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right text-white">{t.matchesPlayed}</td>
                    <td className="py-3.5 px-4 text-right text-[#36E58C]">{t.wins}</td>
                    <td className="py-3.5 px-4 text-right text-[#8993A4]">{t.draws}</td>
                    <td className="py-3.5 px-4 text-right text-[#FF4757]">{t.losses}</td>
                    <td className="py-3.5 px-4 text-right text-white">{t.goalsFor}</td>
                    <td className="py-3.5 px-4 text-right text-[#8993A4]">{t.goalsAgainst}</td>
                    <td className="py-3.5 px-4 text-right text-white">
                      {t.goalDifference > 0 ? `+${t.goalDifference}` : t.goalDifference}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-lg text-[#B6FF32]">
                      {t.points}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-center gap-1">
                        {t.lastResults.slice(-5).map((r, i) => (
                          <span
                            key={i}
                            className="w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center"
                            style={{
                              backgroundColor:
                                r.outcome === 'V'
                                  ? 'rgba(54,229,140,0.18)'
                                  : r.outcome === 'D'
                                    ? 'rgba(255,71,87,0.18)'
                                    : 'rgba(137,147,164,0.2)',
                              color:
                                r.outcome === 'V'
                                  ? '#36E58C'
                                  : r.outcome === 'D'
                                    ? '#FF4757'
                                    : '#8993A4',
                            }}
                          >
                            {r.outcome}
                          </span>
                        ))}
                        {t.lastResults.length === 0 && (
                          <span className="text-xs text-[#8993A4]">—</span>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 6-Jornada Schedule Tabs */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h3 className="font-display font-bold text-3xl text-white flex items-center gap-2.5">
            <Calendar className="w-6 h-6 text-[#00D9FF]" />
            Calendario de 6 Jornadas
          </h3>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#141923] border border-white/10">
            {[1, 2, 3, 4, 5, 6].map((j) => (
              <button
                key={j}
                type="button"
                onClick={() => setJornada(j)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  jornada === j
                    ? 'bg-[#B6FF32] text-[#090B10]'
                    : 'text-[#8993A4] hover:text-white'
                }`}
              >
                Jornada {j}
              </button>
            ))}
          </div>
        </div>

        {jornadaMatches.length === 0 ? (
          <div className="rounded-2xl bg-[#141923] border border-white/10 p-10 text-center">
            <p className="text-sm text-[#8993A4]">
              Aún no hay partidos programados para la Jornada {jornada}. Puedes generar automáticamente las 6 jornadas o agregar partidos manualmente desde el panel de administración.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {jornadaMatches.map((m) => {
              const teamA = m.teamAId ? teamMap.get(m.teamAId) : undefined;
              const teamB = m.teamBId ? teamMap.get(m.teamBId) : undefined;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMatch(m)}
                  className="text-left rounded-2xl bg-[#141923] border border-white/10 hover:border-[#B6FF32]/40 p-5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-[#8993A4] pb-3 border-b border-white/[0.06]">
                    <span>
                      {new Date(m.scheduledAt).toLocaleString('es-ES', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                    <span
                      className="font-semibold"
                      style={{
                        color:
                          m.status === 'En juego'
                            ? '#B6FF32'
                            : m.status === 'Finalizado'
                              ? '#36E58C'
                              : '#00D9FF',
                      }}
                    >
                      {m.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-11 items-center gap-2 py-4">
                    <div className="col-span-4 flex items-center gap-2.5 min-w-0">
                      {teamA && (
                        <TeamLogo
                          name={teamA.displayName}
                          logoUrl={teamA.logoUrl}
                          accentColor={teamA.accentColor}
                          size="sm"
                        />
                      )}
                      <span className="text-sm font-semibold text-white truncate">
                        {teamA?.displayName ?? 'Por definir'}
                      </span>
                    </div>

                    <div className="col-span-3 text-center font-mono-num font-bold text-2xl text-white">
                      {m.status === 'Programado' ? (
                        <span className="text-lg text-[#8993A4]">VS</span>
                      ) : (
                        `${m.scoreA} – ${m.scoreB}`
                      )}
                    </div>

                    <div className="col-span-4 flex items-center justify-end gap-2.5 min-w-0">
                      <span className="text-sm font-semibold text-white truncate">
                        {teamB?.displayName ?? 'Por definir'}
                      </span>
                      {teamB && (
                        <TeamLogo
                          name={teamB.displayName}
                          logoUrl={teamB.logoUrl}
                          accentColor={teamB.accentColor}
                          size="sm"
                        />
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#8993A4] pt-2 border-t border-white/[0.06]">
                    <span>Árbitro: {m.refereeName}</span>
                    <span className="inline-flex items-center gap-1 text-[#B6FF32]">
                      Ver detalle <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
