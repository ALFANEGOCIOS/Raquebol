import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts';
import { Trophy, Award } from 'lucide-react';
import type {
  ComputedPlayerStats,
  ComputedTeamStats,
  TournamentRecordItem,
  TournamentSettingsInfo,
} from '../shared/types.ts';
import { PlayerAvatar, TeamLogo } from './MotionSystem.tsx';

interface StatsCenterViewProps {
  teamStats: ComputedTeamStats[];
  playerStats: ComputedPlayerStats[];
  records: TournamentRecordItem[];
  settings: TournamentSettingsInfo;
}

type StatTab = 'goleadores' | 'asistencias' | 'porteros' | 'jmv' | 'equipos';

export const StatsCenterView: React.FC<StatsCenterViewProps> = ({
  teamStats,
  playerStats,
  records,
  settings,
}) => {
  const [tab, setTab] = useState<StatTab>('goleadores');

  const topScorers = useMemo(
    () => playerStats.slice().sort((a, b) => b.goals - a.goals || b.assists - a.assists),
    [playerStats],
  );
  const topAssists = useMemo(
    () => playerStats.slice().sort((a, b) => b.assists - a.assists || b.goals - a.goals),
    [playerStats],
  );
  const goalkeepers = useMemo(
    () =>
      playerStats
        .filter((p) => p.matchesAsGoalkeeper > 0)
        .sort(
          (a, b) =>
            a.avgGoalsConcededAsGk - b.avgGoalsConcededAsGk || b.cleanSheets - a.cleanSheets,
        ),
    [playerStats],
  );
  const mvpList = useMemo(
    () => playerStats.slice().sort((a, b) => b.mvpScore - a.mvpScore),
    [playerStats],
  );

  const chartData = useMemo(() => {
    if (tab === 'goleadores') {
      return topScorers.slice(0, 8).map((p) => ({
        name: p.firstName,
        value: p.goals,
        color: p.accentColor,
      }));
    }
    if (tab === 'asistencias') {
      return topAssists.slice(0, 8).map((p) => ({
        name: p.firstName,
        value: p.assists,
        color: '#00D9FF',
      }));
    }
    if (tab === 'porteros') {
      return goalkeepers.slice(0, 8).map((p) => ({
        name: p.firstName,
        value: p.avgGoalsConcededAsGk,
        color: '#36E58C',
      }));
    }
    if (tab === 'jmv') {
      return mvpList.slice(0, 8).map((p) => ({
        name: p.firstName,
        value: p.mvpScore,
        color: '#B6FF32',
      }));
    }
    return teamStats.slice(0, 8).map((t) => ({
      name: t.displayName,
      value: t.points,
      color: t.accentColor,
    }));
  }, [tab, topScorers, topAssists, goalkeepers, mvpList, teamStats]);

  const metricLabel =
    tab === 'goleadores'
      ? 'Goles'
      : tab === 'asistencias'
        ? 'Asistencias'
        : tab === 'porteros'
          ? 'Promedio GC'
          : tab === 'jmv'
            ? 'Índice JMV'
            : 'Puntos';

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B6FF32] tracking-wide">
            Cálculos automáticos en tiempo real
          </p>
          <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-white tracking-tight mt-1">
            Centro de Estadísticas
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#141923] border border-white/10">
          {(
            [
              ['goleadores', 'Goleadores'],
              ['asistencias', 'Asistencias'],
              ['porteros', 'Porteros'],
              ['jmv', 'Jugador de la Liga'],
              ['equipos', 'Equipos'],
            ] as Array<[StatTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                tab === id
                  ? 'bg-[#B6FF32] text-[#090B10]'
                  : 'text-[#8993A4] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Recharts Animated Chart */}
      <div className="rounded-2xl bg-[#141923] border border-white/10 p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-display font-bold text-2xl text-white">
            Comparativa · {metricLabel}
          </h3>
          {tab === 'jmv' && (
            <span className="text-xs text-[#8993A4] font-mono-num">
              Gol ×{settings.mvpWeightGoal} · Asist ×{settings.mvpWeightAssist} · Valla ×
              {settings.mvpWeightCleanSheet} · Vic ×{settings.mvpWeightWin}
            </span>
          )}
        </div>
        <div className="w-full h-[290px]">
          {chartData.length === 0 ? (
            <div className="w-full h-full rounded-xl border border-dashed border-white/10 flex flex-col items-center justify-center text-center px-6">
              <Trophy className="w-7 h-7 text-[#8993A4] mb-2" />
              <p className="text-sm font-medium text-white">Sin datos estadísticos aún</p>
              <p className="text-xs text-[#8993A4] mt-1 max-w-sm">
                Las gráficas comparativas se actualizarán automáticamente en cuanto registres equipos y partidos.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 12, left: -14, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#8993A4" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#8993A4" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    backgroundColor: '#0E131D',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '10px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="value" name={metricLabel} radius={[6, 6, 0, 0]} maxBarSize={52}>
                  {chartData.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Rankings Table */}
      <div className="rounded-2xl bg-[#141923] border border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          {tab === 'equipos' ? (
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
                  <th className="py-3.5 px-4 text-right">PTS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono-num">
                {teamStats.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-10 px-4 text-center font-sans text-sm text-[#8993A4]">
                      Aún no hay equipos inscritos en la liga.
                    </td>
                  </tr>
                ) : (
                  teamStats.map((t, idx) => (
                    <tr key={t.teamId} className="hover:bg-white/[0.03]">
                      <td className="py-3.5 px-4 text-[#8993A4]">{idx + 1}</td>
                      <td className="py-3.5 px-4 font-sans font-semibold text-white whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <TeamLogo
                            name={t.displayName}
                            logoUrl={t.logoUrl}
                            accentColor={t.accentColor}
                            size="xs"
                          />
                          <span>{t.displayName}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right text-white">{t.matchesPlayed}</td>
                      <td className="py-3.5 px-4 text-right text-[#36E58C]">{t.wins}</td>
                      <td className="py-3.5 px-4 text-right text-[#8993A4]">{t.draws}</td>
                      <td className="py-3.5 px-4 text-right text-[#FF4757]">{t.losses}</td>
                      <td className="py-3.5 px-4 text-right text-[#B6FF32]">{t.goalsFor}</td>
                      <td className="py-3.5 px-4 text-right text-white">{t.goalsAgainst}</td>
                      <td className="py-3.5 px-4 text-right text-white">
                        {t.goalDifference > 0 ? `+${t.goalDifference}` : t.goalDifference}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-[#00D9FF]">{t.points}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            (() => {
              const rows =
                tab === 'goleadores'
                  ? topScorers
                  : tab === 'asistencias'
                    ? topAssists
                    : tab === 'porteros'
                      ? goalkeepers
                      : mvpList;

              return (
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#0E131D] border-b border-white/10 text-xs text-[#8993A4]">
                    <tr>
                      <th className="py-3.5 px-4">#</th>
                      <th className="py-3.5 px-4">Jugador</th>
                      <th className="py-3.5 px-4">Equipo</th>
                      <th className="py-3.5 px-4 text-right">
                        {tab === 'porteros' ? 'PJ Portero' : 'PJ'}
                      </th>
                      <th className="py-3.5 px-4 text-right">
                        {tab === 'porteros' ? 'GC' : 'Goles'}
                      </th>
                      <th className="py-3.5 px-4 text-right">
                        {tab === 'porteros' ? 'Prom. GC' : 'Asist.'}
                      </th>
                      <th className="py-3.5 px-4 text-right">
                        {tab === 'porteros' ? 'Vallas inv.' : 'Índice JMV'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] font-mono-num">
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 px-4 text-center font-sans text-sm text-[#8993A4]">
                          {tab === 'porteros'
                            ? 'Aún no hay porteros registrados en partidos.'
                            : 'Aún no hay jugadores registrados en la liga.'}
                        </td>
                      </tr>
                    ) : (
                      rows.map((p, idx) => (
                        <tr key={p.playerId} className="hover:bg-white/[0.03]">
                          <td className="py-3 px-4 text-[#8993A4]">{idx + 1}</td>
                          <td className="py-3 px-4 font-sans">
                            <div className="flex items-center gap-3">
                              <PlayerAvatar
                                name={p.fullName}
                                photoUrl={p.photoUrl}
                                accentColor={p.accentColor}
                                size="sm"
                              />
                              <span className="font-semibold text-white whitespace-nowrap">
                                {p.fullName}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-sans text-[#8993A4] whitespace-nowrap">
                            {p.teamName}
                          </td>
                          <td className="py-3 px-4 text-right text-white">
                            {tab === 'porteros' ? p.matchesAsGoalkeeper : p.matchesPlayed}
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-[#B6FF32]">
                            {tab === 'porteros' ? p.goalsConcededAsGk : p.goals}
                          </td>
                          <td className="py-3 px-4 text-right text-[#00D9FF]">
                            {tab === 'porteros' ? p.avgGoalsConcededAsGk : p.assists}
                          </td>
                          <td className="py-3 px-4 text-right font-semibold text-white">
                            {tab === 'porteros' ? p.cleanSheets : p.mvpScore}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              );
            })()
          )}
        </div>
      </div>

      {/* Tournament Records */}
      <div className="space-y-4">
        <h3 className="font-display font-bold text-3xl text-white flex items-center gap-2.5">
          <Trophy className="w-6 h-6 text-[#B6FF32]" />
          Récords de la Liga
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {records.map((rec) => (
            <div
              key={rec.id}
              className="rounded-2xl bg-[#141923] border border-white/10 p-5 flex flex-col justify-between"
            >
              <div>
                <div className="text-xs text-[#8993A4]">{rec.title}</div>
                <div className="font-display font-extrabold text-3xl text-[#B6FF32] mt-2 leading-none">
                  {rec.value}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-white/[0.06]">
                <div className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[#00D9FF] shrink-0" />
                  <span className="truncate">{rec.holder}</span>
                </div>
                <div className="text-[11px] text-[#8993A4] mt-1">{rec.context}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
