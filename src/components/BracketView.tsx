import React from 'react';
import { motion } from 'framer-motion';
import { Trophy, ChevronRight, CircleDot } from 'lucide-react';
import type { BracketRoundItem, MatchItem, TeamRecord } from '../shared/types.ts';
import { PlayerAvatar } from './MotionSystem.tsx';

interface BracketViewProps {
  rounds: BracketRoundItem[];
  teams: TeamRecord[];
  onSelectMatch: (match: MatchItem) => void;
}

export const BracketView: React.FC<BracketViewProps> = ({ rounds, teams, onSelectMatch }) => {
  const teamMap = new Map<number, TeamRecord>(teams.map((t) => [t.id, t]));
  const orders = Array.from(new Set(rounds.map((r) => r.roundOrder))).sort((a, b) => a - b);

  if (rounds.length === 0) {
    return (
      <div className="rounded-2xl bg-[#141923] border border-white/10 p-12 text-center">
        <Trophy className="w-10 h-10 text-[#8993A4] mx-auto mb-3" />
        <h3 className="font-display text-2xl font-bold text-white">Cuadro aún no generado</h3>
        <p className="text-sm text-[#8993A4] mt-1">
          El administrador puede generar automáticamente las llaves a ida y vuelta desde el Panel Admin.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B6FF32] tracking-wide">
            Eliminación directa · Ida y Vuelta
          </p>
          <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-white tracking-tight mt-1">
            Cuadro del Campeonato
          </h2>
          <p className="text-sm text-[#8993A4] mt-2 max-w-2xl">
            Cada serie se define por marcador global tras dos partidos. Si persiste el empate, se resuelve en tanda de tres penaltis por equipo.
          </p>
        </div>
        <div className="text-xs text-[#8993A4] flex items-center gap-4">
          <span>{teams.length} equipos inscritos</span>
          <span aria-hidden="true">·</span>
          <span>{orders.length} rondas activas</span>
        </div>
      </div>

      {/* Horizontal scroll wrapper on mobile, airy columns on desktop */}
      <div className="overflow-x-auto pb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
        <div
          className="grid gap-6 min-w-[760px]"
          style={{
            gridTemplateColumns: `repeat(${orders.length}, minmax(270px, 1fr))`,
          }}
        >
          {orders.map((order, colIdx) => {
            const group = rounds
              .filter((r) => r.roundOrder === order)
              .sort((a, b) => a.matchupSlot - b.matchupSlot);
            const roundTitle = group[0]?.roundName ?? `Ronda ${order}`;
            const isFinal = group[0]?.roundKey === 'final';

            return (
              <div key={order} className="flex flex-col">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/10">
                  <span
                    className={`font-display font-bold text-xl tracking-wide ${
                      isFinal ? 'text-[#B6FF32]' : 'text-white'
                    }`}
                  >
                    {roundTitle}
                  </span>
                  <span className="text-xs text-[#8993A4] font-mono-num">
                    {group.length} {group.length === 1 ? 'serie' : 'series'}
                  </span>
                </div>

                <div className="flex-1 flex flex-col justify-around gap-5">
                  {group.map((rnd, idx) => {
                    const teamA = rnd.teamAId ? teamMap.get(rnd.teamAId) : undefined;
                    const teamB = rnd.teamBId ? teamMap.get(rnd.teamBId) : undefined;
                    const winnerA = Boolean(rnd.winnerTeamId && rnd.winnerTeamId === rnd.teamAId);
                    const winnerB = Boolean(rnd.winnerTeamId && rnd.winnerTeamId === rnd.teamBId);
                    const hasLive =
                      rnd.leg1?.status === 'En juego' || rnd.leg2?.status === 'En juego';

                    return (
                      <motion.div
                        key={rnd.id}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: colIdx * 0.08 + idx * 0.05, duration: 0.35 }}
                        className={`rounded-xl bg-[#141923] border overflow-hidden transition-colors ${
                          isFinal
                            ? 'border-[#B6FF32]/40'
                            : hasLive
                              ? 'border-[#00D9FF]/50'
                              : 'border-white/10 hover:border-white/25'
                        }`}
                      >
                        {/* Card header */}
                        <div className="flex items-center justify-between px-4 py-2 bg-[#0E131D] border-b border-white/[0.06] text-[11px] text-[#8993A4]">
                          <span>
                            {isFinal ? 'Gran Final' : `Serie ${rnd.matchupSlot}`}
                          </span>
                          <span className="font-medium text-white/80">
                            {rnd.winnerTeamId
                              ? rnd.resolvedByPenalty
                                ? 'Definida por penaltis'
                                : 'Finalizada'
                              : hasLive
                                ? 'En juego'
                                : rnd.needsPenalty
                                  ? 'Penaltis pendientes'
                                  : 'Ida / Vuelta'}
                          </span>
                        </div>

                        {/* Team A Row */}
                        <div
                          className={`flex items-center justify-between gap-3 px-4 py-3 border-b border-white/[0.06] ${
                            winnerA ? 'bg-[#36E58C]/[0.08]' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {teamA ? (
                              <PlayerAvatar
                                name={teamA.primaryPlayerName}
                                photoUrl={teamA.players[0]?.photoUrl}
                                accentColor={teamA.accentColor}
                                size="sm"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-white/5 border border-dashed border-white/15 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div
                                className={`text-sm font-semibold truncate ${
                                  winnerA ? 'text-[#36E58C]' : teamA ? 'text-white' : 'text-[#8993A4]'
                                }`}
                              >
                                {teamA?.displayName ?? 'Por definir'}
                              </div>
                              {teamA && (
                                <div className="text-[11px] text-[#8993A4] truncate">
                                  {teamA.players.map((p) => p.firstName).join(' · ')}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 font-mono-num">
                            <span className="text-[11px] text-[#8993A4] w-5 text-center">
                              {rnd.leg1 && rnd.leg1.status !== 'Programado'
                                ? rnd.leg1.teamAId === rnd.teamAId
                                  ? rnd.leg1.scoreA
                                  : rnd.leg1.scoreB
                                : '–'}
                            </span>
                            <span className="text-[11px] text-[#8993A4] w-5 text-center">
                              {rnd.leg2 && rnd.leg2.status !== 'Programado'
                                ? rnd.leg2.teamAId === rnd.teamAId
                                  ? rnd.leg2.scoreA
                                  : rnd.leg2.scoreB
                                : '–'}
                            </span>
                            <span
                              className={`text-base font-bold w-7 text-right ${
                                winnerA ? 'text-[#36E58C]' : 'text-white'
                              }`}
                            >
                              {teamA && (rnd.leg1?.status !== 'Programado' || rnd.leg2?.status !== 'Programado')
                                ? rnd.aggregateA
                                : '–'}
                            </span>
                          </div>
                        </div>

                        {/* Team B Row */}
                        <div
                          className={`flex items-center justify-between gap-3 px-4 py-3 ${
                            winnerB ? 'bg-[#36E58C]/[0.08]' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {teamB ? (
                              <PlayerAvatar
                                name={teamB.primaryPlayerName}
                                photoUrl={teamB.players[0]?.photoUrl}
                                accentColor={teamB.accentColor}
                                size="sm"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-white/5 border border-dashed border-white/15 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div
                                className={`text-sm font-semibold truncate ${
                                  winnerB ? 'text-[#36E58C]' : teamB ? 'text-white' : 'text-[#8993A4]'
                                }`}
                              >
                                {teamB?.displayName ?? 'Por definir'}
                              </div>
                              {teamB && (
                                <div className="text-[11px] text-[#8993A4] truncate">
                                  {teamB.players.map((p) => p.firstName).join(' · ')}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 font-mono-num">
                            <span className="text-[11px] text-[#8993A4] w-5 text-center">
                              {rnd.leg1 && rnd.leg1.status !== 'Programado'
                                ? rnd.leg1.teamAId === rnd.teamBId
                                  ? rnd.leg1.scoreA
                                  : rnd.leg1.scoreB
                                : '–'}
                            </span>
                            <span className="text-[11px] text-[#8993A4] w-5 text-center">
                              {rnd.leg2 && rnd.leg2.status !== 'Programado'
                                ? rnd.leg2.teamAId === rnd.teamBId
                                  ? rnd.leg2.scoreA
                                  : rnd.leg2.scoreB
                                : '–'}
                            </span>
                            <span
                              className={`text-base font-bold w-7 text-right ${
                                winnerB ? 'text-[#36E58C]' : 'text-white'
                              }`}
                            >
                              {teamB && (rnd.leg1?.status !== 'Programado' || rnd.leg2?.status !== 'Programado')
                                ? rnd.aggregateB
                                : '–'}
                            </span>
                          </div>
                        </div>

                        {/* Penalty summary if applicable */}
                        {rnd.penaltyShootout && (
                          <div className="px-4 py-2 bg-[#B6FF32]/[0.07] border-t border-white/[0.06] flex items-center justify-between text-xs">
                            <span className="text-[#B6FF32] font-medium flex items-center gap-1.5">
                              <CircleDot className="w-3.5 h-3.5" />
                              Tanda de penaltis
                            </span>
                            <span className="font-mono-num font-bold text-white">
                              {rnd.penaltyShootout.scoreA} – {rnd.penaltyShootout.scoreB}
                            </span>
                          </div>
                        )}

                        {/* Interactive leg buttons */}
                        <div className="grid grid-cols-2 border-t border-white/[0.06] text-xs divide-x divide-white/[0.06]">
                          <button
                            type="button"
                            disabled={!rnd.leg1}
                            onClick={() => rnd.leg1 && onSelectMatch(rnd.leg1)}
                            className="py-2.5 px-3 text-[#8993A4] hover:text-white hover:bg-white/[0.04] transition-colors flex items-center justify-between cursor-pointer disabled:opacity-40"
                          >
                            <span>Ida</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={!rnd.leg2}
                            onClick={() => rnd.leg2 && onSelectMatch(rnd.leg2)}
                            className="py-2.5 px-3 text-[#8993A4] hover:text-white hover:bg-white/[0.04] transition-colors flex items-center justify-between cursor-pointer disabled:opacity-40"
                          >
                            <span>Vuelta</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Column legend */}
      <div className="flex flex-wrap items-center gap-6 text-xs text-[#8993A4] pt-2 border-t border-white/[0.08]">
        <span>Columnas numéricas: Ida · Vuelta · Marcador Global</span>
        <span aria-hidden="true">·</span>
        <span className="text-[#36E58C]">Texto verde indica equipo clasificado</span>
        <span aria-hidden="true">·</span>
        <span>Haz clic en Ida o Vuelta para abrir el Centro de Partido</span>
      </div>
    </div>
  );
};
