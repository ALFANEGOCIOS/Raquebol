import React, { useEffect, useState, useCallback } from 'react';
import { MotionConfig, motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Trophy, Target, Calendar, Flame, ShieldAlert } from 'lucide-react';

import type { BootstrapPayload, MatchItem } from './shared/types.ts';
import { setAdminToken } from './lib/admin-auth.ts';
import { Navbar, type NavTab } from './components/Navbar.tsx';
import { RaquebolLogo } from './components/RaquebolLogo.tsx';
import {
  HeroIntroSequence,
  FloatingAmbientBalls,
  AnimatedCounter,
  InteractiveRacket,
  PlayerAvatar,
  CountdownClock,
  SuspensionCountdown,
} from './components/MotionSystem.tsx';
import { RaquebolField } from './components/RaquebolField.tsx';
import { LeagueStandingsView } from './components/LeagueStandingsView.tsx';
import { MatchesView } from './components/MatchesView.tsx';
import { TeamsPlayersView } from './components/TeamsPlayersView.tsx';
import { StatsCenterView } from './components/StatsCenterView.tsx';
import { RulesView } from './components/RulesView.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';

export default function App() {
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [activeTab, setActiveTab] = useState<NavTab>('inicio');
  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(null);
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'lime' | 'red' } | null>(null);

  const [adminUser, setAdminUser] = useState<{
    username: string;
    displayName: string;
    role: string;
  } | null>(null);

  const pushToast = useCallback((text: string, tone: 'lime' | 'red' = 'lime') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  }, []);

  const fetchBootstrap = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('No se pudo cargar la liga.');
      const payload = (await res.json()) as BootstrapPayload;
      setData(payload);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al conectar con el servidor.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBootstrap();
  }, [fetchBootstrap]);

  const handleOpenMatch = (match: MatchItem | number) => {
    const id = typeof match === 'number' ? match : match.id;
    setSelectedMatchId(id);
    setActiveTab('partidos');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const featuredMatch =
    data?.matches.find((m) => m.status === 'En juego') ??
    data?.summary.nextMatch ??
    data?.summary.latestMatch ??
    null;

  const teamMap = new Map((data?.teams ?? []).map((t) => [t.id, t]));
  const playerMap = new Map((data?.players ?? []).map((p) => [p.id, p]));

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[#090B10] text-white flex flex-col">
        {showIntro && <HeroIntroSequence onComplete={() => setShowIntro(false)} />}
        <FloatingAmbientBalls />

        <Navbar
          activeTab={activeTab}
          onNavigate={(t) => {
            setActiveTab(t);
            if (t !== 'partidos') setSelectedMatchId(null);
          }}
          isAdminSignedIn={Boolean(adminUser)}
        />

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              className={`fixed top-20 right-4 z-50 px-4 py-3 rounded-xl border text-sm font-medium shadow-2xl ${
                toast.tone === 'red'
                  ? 'bg-[#1A0E12] border-[#FF4757]/60 text-[#FF4757]'
                  : 'bg-[#111814] border-[#B6FF32]/60 text-[#B6FF32]'
              }`}
            >
              {toast.text}
            </motion.div>
          )}
        </AnimatePresence>

        <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          {loading ? (
            <div className="py-32 flex flex-col items-center justify-center gap-4">
              <RaquebolLogo size={54} animated />
              <p className="text-sm text-[#8993A4]">Cargando liga oficial...</p>
            </div>
          ) : error || !data ? (
            <div className="py-24 text-center space-y-4">
              <p className="text-base text-[#FF4757]">{error || 'Error inesperado'}</p>
              <button
                type="button"
                onClick={() => void fetchBootstrap()}
                className="px-5 py-2.5 rounded-lg bg-[#B6FF32] text-[#090B10] font-semibold text-sm cursor-pointer"
              >
                Reintentar
              </button>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {activeTab === 'inicio' && (
                <motion.div
                  key="inicio"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-16 sm:space-y-24"
                >
                  {/* HERO SPLIT */}
                  <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                    <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#8993A4]">
                        <span className="text-[#B6FF32] font-semibold">
                          {data.activeTournament.name}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Liga de 6 jornadas</span>
                        <span aria-hidden="true">·</span>
                        <span>{data.activeTournament.location}</span>
                      </div>

                      <h1 className="font-display font-extrabold text-[clamp(3.2rem,6vw,5.4rem)] leading-[0.94] tracking-tight text-white rq-text-balance">
                        Raqueta, cemento y{' '}
                        <span className="text-[#B6FF32]">gloria directa</span>.
                      </h1>

                      <p className="text-base sm:text-lg text-[#8993A4] max-w-xl leading-relaxed">
                        Liga oficial de 6 jornadas con equipos de dos jugadores, nombres propios y dos porterías paralelas situadas sobre el lado largo de la cancha de concreto.
                      </p>

                      <div className="flex flex-wrap items-center gap-4 pt-2">
                        <button
                          type="button"
                          onClick={() => setActiveTab('llaves')}
                          className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#B6FF32] text-[#090B10] font-bold text-sm tracking-wide hover:brightness-105 transition-all rq-glow-lime cursor-pointer"
                        >
                          EXPLORAR LA LIGA
                          <ArrowRight className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const el = document.getElementById('cancha-interactiva');
                            el?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white font-semibold text-sm border border-white/10 transition-colors cursor-pointer"
                        >
                          Probar la cancha
                        </button>
                        <InteractiveRacket size={46} accent="#B6FF32" />
                      </div>
                    </div>

                    <div className="lg:col-span-5 flex">
                      <div className="relative w-full min-h-[300px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-white/10 bg-[#141923]">
                        <img
                          src="/src/assets/images/raquebol_gear_action_1798333005830.jpg"
                          alt="Raqueta de carbono impactando una pelota de ping-pong sobre concreto en RAQUEBOL LEAGUE"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#090B10] via-[#090B10]/25 to-transparent" />
                        <div className="absolute bottom-0 left-0 right-0 p-6">
                          <div className="text-xs font-medium text-[#00D9FF]">
                            {featuredMatch ? `Partido destacado · ${featuredMatch.roundName}` : 'Temporada 1 · 6 Jornadas'}
                          </div>
                          <div className="font-display font-bold text-2xl sm:text-3xl text-white mt-1">
                            {featuredMatch?.teamAId
                              ? `${teamMap.get(featuredMatch.teamAId)?.displayName} vs ${teamMap.get(featuredMatch.teamBId ?? 0)?.displayName ?? 'Por definir'}`
                              : 'Inscribe los equipos para iniciar la liga'}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              featuredMatch ? handleOpenMatch(featuredMatch) : setActiveTab('admin')
                            }
                            className="mt-3 text-xs font-semibold text-[#B6FF32] hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            {featuredMatch ? 'Abrir centro de partido' : 'Ir al panel de administración'}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* 4-COLUMN LEAGUE KPI STRIP */}
                  <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      {
                        label: 'Equipos inscritos',
                        value: data.summary.teamsCount,
                        sub: '2 jugadores por equipo',
                        accent: '#B6FF32',
                      },
                      {
                        label: 'Jugadores registrados',
                        value: data.summary.playersCount,
                        sub: `Inscripción ${data.activeTournament.entryFeePlayerUsd.toLocaleString('es-ES')} CUP c/u`,
                        accent: '#00D9FF',
                      },
                      {
                        label: 'Goles oficiales',
                        value: data.summary.totalGoals,
                        sub: `${data.summary.completedMatches} partidos finalizados`,
                        accent: '#36E58C',
                      },
                      {
                        label: 'Jornada actual',
                        value: data.summary.currentRound,
                        sub: 'Liga regular de 6 fechas',
                        accent: '#FFFFFF',
                        isText: true,
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-2xl bg-[#141923] border border-white/10 p-5 sm:p-6"
                      >
                        <div className="text-xs text-[#8993A4]">{stat.label}</div>
                        <div
                          className="font-display font-extrabold text-3xl sm:text-4xl mt-1.5 leading-none"
                          style={{ color: stat.accent }}
                        >
                          {stat.isText ? (
                            stat.value
                          ) : (
                            <AnimatedCounter value={Number(stat.value)} />
                          )}
                        </div>
                        <div className="text-xs text-[#8993A4] mt-2">{stat.sub}</div>
                      </div>
                    ))}
                  </section>

                  {/* Active Red Card Alerts */}
                  {data.activeSuspensions.length > 0 && (
                    <section className="space-y-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#FF4757]">
                        <ShieldAlert className="w-4 h-4" />
                        <span>Expulsiones activas en juego</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {data.activeSuspensions.map((s) => (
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
                    </section>
                  )}

                  {/* NEXT MATCH + LATEST RESULT + LEADER + TOP SCORER */}
                  <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    <div className="lg:col-span-6 rounded-2xl bg-[#141923] border border-white/10 p-6 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-xs text-[#8993A4]">
                        <span className="inline-flex items-center gap-1.5 text-[#00D9FF] font-semibold">
                          <Calendar className="w-3.5 h-3.5" />
                          Próximo partido programado
                        </span>
                        <span>{data.summary.nextMatch?.roundName ?? 'Por programar'}</span>
                      </div>

                      {data.summary.nextMatch ? (
                        <div className="my-5 space-y-4">
                          <div className="font-display font-bold text-3xl text-white leading-tight">
                            {teamMap.get(data.summary.nextMatch.teamAId ?? 0)?.displayName ?? 'TBD'}{' '}
                            <span className="text-[#8993A4]">vs</span>{' '}
                            {teamMap.get(data.summary.nextMatch.teamBId ?? 0)?.displayName ?? 'TBD'}
                          </div>
                          <CountdownClock targetIso={data.summary.nextMatch.scheduledAt} />
                        </div>
                      ) : (
                        <p className="text-sm text-[#8993A4] my-6">
                          Aún no hay partidos programados. Podrás crear el calendario de las 6 jornadas desde el panel de administración.
                        </p>
                      )}

                      {data.summary.nextMatch && (
                        <button
                          type="button"
                          onClick={() => handleOpenMatch(data.summary.nextMatch!)}
                          className="self-start text-xs font-semibold text-[#B6FF32] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          Ver previa del encuentro
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2 rounded-2xl bg-[#141923] border border-white/10 p-5 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-xs text-[#8993A4]">Último resultado oficial</div>
                          <div className="font-display font-bold text-2xl text-white mt-1 truncate">
                            {data.summary.latestMatch
                              ? `${teamMap.get(data.summary.latestMatch.teamAId ?? 0)?.displayName} vs ${teamMap.get(data.summary.latestMatch.teamBId ?? 0)?.displayName}`
                              : 'Sin partidos finalizados todavía'}
                          </div>
                        </div>
                        {data.summary.latestMatch && (
                          <button
                            type="button"
                            onClick={() => handleOpenMatch(data.summary.latestMatch!)}
                            className="font-mono-num font-bold text-3xl text-[#36E58C] shrink-0 cursor-pointer"
                          >
                            {data.summary.latestMatch.scoreA}–{data.summary.latestMatch.scoreB}
                          </button>
                        )}
                      </div>

                      <div className="rounded-2xl bg-[#141923] border border-white/10 p-5 flex flex-col justify-between">
                        <div className="text-xs text-[#8993A4] flex items-center gap-1.5">
                          <Trophy className="w-3.5 h-3.5 text-[#B6FF32]" />
                          Líder de la liga
                        </div>
                        <div className="mt-3">
                          <div className="font-display font-bold text-2xl text-white truncate">
                            {data.summary.leader?.displayName ?? 'Por definir'}
                          </div>
                          <div className="text-xs text-[#B6FF32] font-mono-num mt-1">
                            {data.summary.leader
                              ? `${data.summary.leader.points} pts · ${data.summary.leader.wins}G`
                              : '0 pts'}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-[#141923] border border-white/10 p-5 flex items-center gap-3.5">
                        {data.summary.topScorer && (
                          <PlayerAvatar
                            name={data.summary.topScorer.fullName}
                            photoUrl={data.summary.topScorer.photoUrl}
                            accentColor={data.summary.topScorer.accentColor}
                            size="md"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs text-[#8993A4] flex items-center gap-1">
                            <Target className="w-3.5 h-3.5 text-[#00D9FF]" />
                            Máximo goleador
                          </div>
                          <div className="font-display font-bold text-xl text-white truncate mt-0.5">
                            {data.summary.topScorer?.firstName ?? 'Por definir'}
                          </div>
                          <div className="text-xs text-[#00D9FF] font-mono-num">
                            {data.summary.topScorer?.goals ?? 0} goles
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* SIGNATURE INTERACTIVE PLAYING FIELD (LONG SIDE PARALLEL GOALS) */}
                  <section id="cancha-interactiva" className="space-y-6">
                    <div>
                      <p className="text-xs font-medium text-[#B6FF32] tracking-wide">
                        Arquitectura oficial sobre concreto
                      </p>
                      <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-white tracking-tight mt-1">
                        La Cancha Interactiva
                      </h2>
                      <p className="text-sm text-[#8993A4] mt-2 max-w-2xl">
                        Las dos porterías se ubican en paralelo a lo largo del lado largo de la cancha, separadas por una única estructura rectangular de tres divisiones con flores en su sección superior.
                      </p>
                    </div>

                    <RaquebolField
                      teamA={data.teams[0]}
                      teamB={data.teams[1]}
                      interactiveDemo
                    />
                  </section>

                  {/* "EL CAMINO HACIA LA GLORIA" — LEAGUE STANDINGS & 6 JORNADAS */}
                  <section className="space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-[#00D9FF] tracking-wide inline-flex items-center gap-1.5">
                          <Flame className="w-3.5 h-3.5" />
                          Liga regular de 6 jornadas
                        </p>
                        <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-white tracking-tight mt-1">
                          EL CAMINO HACIA LA GLORIA
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('llaves')}
                        className="text-sm font-semibold text-[#B6FF32] hover:underline inline-flex items-center gap-1.5 cursor-pointer self-start"
                      >
                        Ver tabla completa
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>

                    <LeagueStandingsView
                      teamStats={data.teamStats}
                      teams={data.teams}
                      matches={data.matches}
                      onSelectMatch={handleOpenMatch}
                    />
                  </section>
                </motion.div>
              )}

              {activeTab === 'partidos' && (
                <motion.div
                  key="partidos"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <MatchesView
                    matches={data.matches}
                    teams={data.teams}
                    players={data.players}
                    selectedMatchId={selectedMatchId}
                    onSelectMatch={setSelectedMatchId}
                  />
                </motion.div>
              )}

              {activeTab === 'llaves' && (
                <motion.div
                  key="llaves"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <LeagueStandingsView
                    teamStats={data.teamStats}
                    teams={data.teams}
                    matches={data.matches}
                    onSelectMatch={handleOpenMatch}
                  />
                </motion.div>
              )}

              {activeTab === 'equipos' && (
                <motion.div
                  key="equipos"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <TeamsPlayersView
                    teams={data.teams}
                    teamStats={data.teamStats}
                    playerStats={data.playerStats}
                    matches={data.matches}
                    onSelectMatch={handleOpenMatch}
                  />
                </motion.div>
              )}

              {activeTab === 'estadisticas' && (
                <motion.div
                  key="estadisticas"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <StatsCenterView
                    teamStats={data.teamStats}
                    playerStats={data.playerStats}
                    records={data.records}
                    settings={data.settings}
                  />
                </motion.div>
              )}

              {activeTab === 'reglamento' && (
                <motion.div
                  key="reglamento"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <RulesView />
                </motion.div>
              )}

              {activeTab === 'admin' && (
                <motion.div
                  key="admin"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <AdminDashboard
                    data={data}
                    adminUser={adminUser}
                    onLoginSuccess={(_token, user) => {
                      setAdminUser(user);
                      pushToast(`Bienvenido, ${user.username}.`, 'lime');
                    }}
                    onLogout={() => {
                      setAdminToken(null);
                      setAdminUser(null);
                      pushToast('Sesión cerrada.', 'lime');
                    }}
                    onDataUpdated={(next, msg) => {
                      setData(next);
                      pushToast(msg, 'lime');
                    }}
                    onError={(msg) => pushToast(msg, 'red')}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </main>

        <footer className="relative z-10 border-t border-white/[0.08] bg-[#090B10] mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <RaquebolLogo size={26} showWordmark />
            <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-[#8993A4]">
              <button type="button" onClick={() => setActiveTab('partidos')} className="hover:text-white cursor-pointer">
                Partidos
              </button>
              <button type="button" onClick={() => setActiveTab('llaves')} className="hover:text-white cursor-pointer">
                Liga
              </button>
              <button type="button" onClick={() => setActiveTab('equipos')} className="hover:text-white cursor-pointer">
                Equipos
              </button>
              <button type="button" onClick={() => setActiveTab('estadisticas')} className="hover:text-white cursor-pointer">
                Estadísticas
              </button>
              <button type="button" onClick={() => setActiveTab('reglamento')} className="hover:text-white cursor-pointer">
                Reglamento
              </button>
            </div>
            <p className="text-xs text-[#8993A4]">© {new Date().getFullYear()} RAQUEBOL LEAGUE</p>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
