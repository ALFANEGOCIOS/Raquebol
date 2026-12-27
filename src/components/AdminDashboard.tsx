import React, { useEffect, useMemo, useState } from 'react';
import {
  Lock,
  LogOut,
  Plus,
  Target,
  AlertOctagon,
  Trash2,
  Shuffle,
  DollarSign,
  Sliders,
  History,
  Upload,
  Calendar,
  Pencil,
} from 'lucide-react';
import type { BootstrapPayload } from '../shared/types.ts';
import { adminFetch, setAdminToken } from '../lib/admin-auth.ts';
import { compressLogoToDataUrl } from '../lib/image-utils.ts';
import { PlayerAvatar, SuspensionCountdown, TeamLogo } from './MotionSystem.tsx';

interface AdminDashboardProps {
  data: BootstrapPayload;
  adminUser: { username: string; displayName: string; role: string } | null;
  onLoginSuccess: (token: string, user: { username: string; displayName: string; role: string }) => void;
  onLogout: () => void;
  onDataUpdated: (next: BootstrapPayload, message: string) => void;
  onError: (msg: string) => void;
}

type AdminTab = 'equipos' | 'jornadas' | 'partido' | 'pagos' | 'ajustes' | 'auditoria';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  data,
  adminUser,
  onLoginSuccess,
  onLogout,
  onDataUpdated,
  onError,
}) => {
  const [tab, setTab] = useState<AdminTab>(data.teams.length === 0 ? 'equipos' : 'partido');
  const [busy, setBusy] = useState(false);

  // Username & Password login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  // Match console state
  const defaultMatch =
    data.matches.find((m) => m.status === 'En juego') ??
    data.matches.find((m) => m.teamAId && m.teamBId) ??
    data.matches[0];
  const [matchId, setMatchId] = useState<number>(defaultMatch?.id ?? 0);
  const activeMatch = data.matches.find((m) => m.id === matchId) ?? defaultMatch ?? null;

  const teamMap = useMemo(() => new Map(data.teams.map((t) => [t.id, t])), [data.teams]);
  const playerMap = useMemo(() => new Map(data.players.map((p) => [p.id, p])), [data.players]);

  const [goalTeamId, setGoalTeamId] = useState<number>(0);
  const [scorerId, setScorerId] = useState<number>(0);
  const [assisterId, setAssisterId] = useState<number>(0);
  const [goalZone, setGoalZone] = useState<'upper' | 'lower'>('upper');
  const [rcTeamId, setRcTeamId] = useState<number>(0);
  const [rcPlayerId, setRcPlayerId] = useState<number>(0);
  const [rcReason, setRcReason] = useState('Contacto físico prohibido');

  useEffect(() => {
    if (activeMatch?.teamAId) {
      setGoalTeamId((cur) =>
        cur === activeMatch.teamAId || cur === activeMatch.teamBId ? cur : activeMatch.teamAId!,
      );
      setRcTeamId((cur) =>
        cur === activeMatch.teamAId || cur === activeMatch.teamBId ? cur : activeMatch.teamAId!,
      );
    }
  }, [activeMatch?.id, activeMatch?.teamAId, activeMatch?.teamBId]);

  // New team form (Proper team name + 2 players)
  const [teamName, setTeamName] = useState('');
  const [teamAccent, setTeamAccent] = useState('#B6FF32');
  const [teamLogoUrl, setTeamLogoUrl] = useState('');
  const [p1First, setP1First] = useState('');
  const [p1Last, setP1Last] = useState('');
  const [p1Num, setP1Num] = useState(7);
  const [p2First, setP2First] = useState('');
  const [p2Last, setP2Last] = useState('');
  const [p2Num, setP2Num] = useState(11);

  // Manual match scheduling form
  const [newMatchJornada, setNewMatchJornada] = useState(1);
  const [newMatchTeamA, setNewMatchTeamA] = useState<number>(data.teams[0]?.id ?? 0);
  const [newMatchTeamB, setNewMatchTeamB] = useState<number>(data.teams[1]?.id ?? 0);
  const [newMatchDate, setNewMatchDate] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    d.setMinutes(0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [newMatchRef, setNewMatchRef] = useState('Árbitro Oficial');

  // Team delete inline confirmation state
  const [confirmDeleteTeamId, setConfirmDeleteTeamId] = useState<number | null>(null);

  // Team inline edit state
  const [editingTeamId, setEditingTeamId] = useState<number | null>(null);
  const [editTeamName, setEditTeamName] = useState('');
  const [editTeamAccent, setEditTeamAccent] = useState('#B6FF32');

  // Player inline edit / substitute state
  const [editingPlayerId, setEditingPlayerId] = useState<number | null>(null);
  const [editPFirst, setEditPFirst] = useState('');
  const [editPLast, setEditPLast] = useState('');
  const [editPNum, setEditPNum] = useState(1);
  const [editPRole, setEditPRole] = useState<'Ofensivo' | 'Defensivo' | 'Mixto'>('Ofensivo');

  // Payment form (CUP)
  const [payRegId, setPayRegId] = useState<number>(data.registrations[0]?.id ?? 0);
  const [payName, setPayName] = useState('');
  const [payAmount, setPayAmount] = useState(data.activeTournament.entryFeePlayerUsd || 50);
  const [payMethod, setPayMethod] = useState<
    'Efectivo' | 'Transferencia' | 'Transfermóvil' | 'EnZona' | 'Tarjeta' | 'Zelle'
  >('Transferencia');
  const [payStatus, setPayStatus] = useState<'Pagado' | 'Pendiente'>('Pagado');

  // Editable CUP registration fee state
  const [feeTeamCup, setFeeTeamCup] = useState(data.activeTournament.entryFeeTeamUsd);
  const [feePlayerCup, setFeePlayerCup] = useState(data.activeTournament.entryFeePlayerUsd);

  useEffect(() => {
    setFeeTeamCup(data.activeTournament.entryFeeTeamUsd);
    setFeePlayerCup(data.activeTournament.entryFeePlayerUsd);
  }, [data.activeTournament.id, data.activeTournament.entryFeeTeamUsd, data.activeTournament.entryFeePlayerUsd]);

  // Settings form
  const [wGoal, setWGoal] = useState(data.settings.mvpWeightGoal);
  const [wAssist, setWAssist] = useState(data.settings.mvpWeightAssist);
  const [wClean, setWClean] = useState(data.settings.mvpWeightCleanSheet);
  const [wWin, setWWin] = useState(data.settings.mvpWeightWin);

  // New league form
  const [newLName, setNewLName] = useState('');
  const [newLSeason, setNewLSeason] = useState('Temporada 2');
  const [newLLoc, setNewLLoc] = useState('Cancha Central de Concreto');
  const [newLFeeTeam, setNewLFeeTeam] = useState(data.activeTournament.entryFeeTeamUsd);
  const [newLFeePlayer, setNewLFeePlayer] = useState(data.activeTournament.entryFeePlayerUsd);

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoginBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        onError(json.error || 'Usuario o contraseña incorrectos.');
        return;
      }
      setAdminToken(json.token);
      onLoginSuccess(json.token, json.user);
      setPassword('');
    } catch {
      onError('No se pudo conectar con el servidor de autenticación.');
    } finally {
      setLoginBusy(false);
    }
  }

  async function runAdminAction(
    url: string,
    method: string,
    body: unknown,
    successMsg: string,
  ) {
    setBusy(true);
    try {
      const res = await adminFetch(url, {
        method,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          onLogout();
        }
        onError(json.error || 'Ocurrió un error al guardar el cambio.');
        return;
      }
      onDataUpdated(json as BootstrapPayload, successMsg);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error de comunicación con el servidor.');
    } finally {
      setBusy(false);
    }
  }

  const handlePhotoUpload = async (playerId: number, file: File) => {
    if (file.size > 1.5 * 1024 * 1024) {
      onError('La imagen debe pesar menos de 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void runAdminAction(
          `/api/admin/players/${playerId}`,
          'PATCH',
          { photoUrl: reader.result },
          'Fotografía del jugador actualizada.',
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const handleTeamLogoSelect = async (file: File, teamId?: number) => {
    try {
      const compressed = await compressLogoToDataUrl(file, 256);
      if (teamId !== undefined) {
        await runAdminAction(
          `/api/admin/teams/${teamId}`,
          'PATCH',
          { logoUrl: compressed },
          'Escudo del equipo actualizado.',
        );
      } else {
        setTeamLogoUrl(compressed);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo procesar el escudo.');
    }
  };

  // Username/Password Login Gate
  if (!adminUser) {
    return (
      <div className="max-w-md mx-auto py-14">
        <form
          onSubmit={(e) => void handleLoginSubmit(e)}
          className="rounded-2xl bg-[#141923] border border-white/10 p-8 space-y-6"
        >
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-[#B6FF32]/15 text-[#B6FF32] flex items-center justify-center mx-auto">
              <Lock className="w-7 h-7" />
            </div>
            <h2 className="font-display font-extrabold text-4xl text-white">
              Acceso Administrador
            </h2>
            <p className="text-sm text-[#8993A4]">
              Ingresa tus credenciales de administración para gestionar equipos, jornadas, resultados y pagos de la liga.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="admin-user" className="block text-xs font-medium text-[#8993A4] mb-1.5">
                Usuario
              </label>
              <input
                id="admin-user"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Tu usuario"
                className="w-full px-4 py-3 rounded-xl bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B6FF32]"
              />
            </div>

            <div>
              <label htmlFor="admin-pass" className="block text-xs font-medium text-[#8993A4] mb-1.5">
                Contraseña
              </label>
              <input
                id="admin-pass"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tu contraseña"
                className="w-full px-4 py-3 rounded-xl bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B6FF32]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loginBusy}
            className="w-full py-3 rounded-xl bg-[#B6FF32] text-[#090B10] font-bold text-sm hover:brightness-105 transition-all cursor-pointer disabled:opacity-50"
          >
            {loginBusy ? 'Verificando...' : 'Entrar al Panel Admin'}
          </button>
        </form>
      </div>
    );
  }

  const teamA = activeMatch?.teamAId ? teamMap.get(activeMatch.teamAId) : undefined;
  const teamB = activeMatch?.teamBId ? teamMap.get(activeMatch.teamBId) : undefined;
  const selectedGoalTeam = teamMap.get(goalTeamId || activeMatch?.teamAId || 0);
  const selectedRcTeam = teamMap.get(rcTeamId || activeMatch?.teamAId || 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <p className="text-xs font-medium text-[#B6FF32]">
            Sesión autorizada · {adminUser.username}
          </p>
          <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-white tracking-tight mt-1">
            Administración de la Liga
          </h2>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-[#8993A4] hover:text-white text-xs font-medium border border-white/10 cursor-pointer self-start"
        >
          <LogOut className="w-4 h-4" />
          Cerrar sesión
        </button>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#141923] border border-white/10">
        {(
          [
            ['equipos', 'Equipos y Jugadores'],
            ['jornadas', 'Calendario 6 Jornadas'],
            ['partido', 'Partido en Vivo'],
            ['pagos', 'Inscripciones CUP'],
            ['ajustes', 'Liga y JMV'],
            ['auditoria', 'Auditoría'],
          ] as Array<[AdminTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              tab === id ? 'bg-[#B6FF32] text-[#090B10]' : 'text-[#8993A4] hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: TEAMS & PLAYERS (PROPER TEAM NAMES) */}
      {tab === 'equipos' && (
        <div className="space-y-8">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runAdminAction(
                '/api/admin/teams',
                'POST',
                {
                  tournamentId: data.activeTournament.id,
                  displayName: teamName,
                  accentColor: teamAccent,
                  logoUrl: teamLogoUrl,
                  player1: {
                    firstName: p1First,
                    lastName: p1Last,
                    jerseyNumber: Number(p1Num) || 7,
                    preferredRole: 'Ofensivo',
                  },
                  player2: {
                    firstName: p2First,
                    lastName: p2Last,
                    jerseyNumber: Number(p2Num) || 11,
                    preferredRole: 'Defensivo',
                  },
                },
                `Equipo "${teamName}" inscrito correctamente.`,
              );
              setTeamName('');
              setTeamLogoUrl('');
              setP1First('');
              setP1Last('');
              setP2First('');
              setP2Last('');
            }}
            className="rounded-2xl bg-[#141923] border border-white/10 p-6 space-y-5"
          >
            <h3 className="font-display font-bold text-2xl text-white flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#B6FF32]" />
              Inscribir Equipo (Nombre Propio + 2 Jugadores)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
              <div className="sm:col-span-6">
                <label className="block text-xs text-[#8993A4] mb-1">Nombre oficial del equipo</label>
                <input
                  required
                  placeholder="Ej: Los Relámpagos, Concreto FC, Titanes..."
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#8993A4] mb-1">Color</label>
                <input
                  type="color"
                  value={teamAccent}
                  onChange={(e) => setTeamAccent(e.target.value)}
                  className="w-full h-10 rounded-lg bg-[#090B10] border border-white/15 cursor-pointer"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs text-[#8993A4] mb-1">Logo o escudo (opcional)</label>
                <div className="flex items-center gap-2.5">
                  <TeamLogo
                    name={teamName || 'RQ'}
                    logoUrl={teamLogoUrl}
                    accentColor={teamAccent}
                    size="sm"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-white border border-white/10 cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    Subir escudo
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (f) void handleTeamLogoSelect(f);
                      }}
                    />
                  </label>
                  {teamLogoUrl && (
                    <button
                      type="button"
                      onClick={() => setTeamLogoUrl('')}
                      className="text-xs text-[#FF4757] hover:underline cursor-pointer"
                    >
                      Quitar
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[#B6FF32]">Jugador 1</div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    placeholder="Nombre"
                    value={p1First}
                    onChange={(e) => setP1First(e.target.value)}
                    className="px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                  />
                  <input
                    placeholder="Apellido (opcional)"
                    value={p1Last}
                    onChange={(e) => setP1Last(e.target.value)}
                    className="px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    max={99}
                    placeholder="#"
                    value={p1Num}
                    onChange={(e) => setP1Num(Number(e.target.value))}
                    className="px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[#00D9FF]">Jugador 2</div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    placeholder="Nombre"
                    value={p2First}
                    onChange={(e) => setP2First(e.target.value)}
                    className="px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                  />
                  <input
                    placeholder="Apellido (opcional)"
                    value={p2Last}
                    onChange={(e) => setP2Last(e.target.value)}
                    className="px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    max={99}
                    placeholder="#"
                    value={p2Num}
                    onChange={(e) => setP2Num(Number(e.target.value))}
                    className="px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="py-2.5 px-6 rounded-lg bg-[#B6FF32] text-[#090B10] font-semibold text-sm hover:brightness-105 cursor-pointer disabled:opacity-50"
            >
              Registrar Equipo ({data.activeTournament.entryFeeTeamUsd.toLocaleString('es-ES')} CUP)
            </button>
          </form>

          {data.teams.length === 0 ? (
            <div className="rounded-2xl bg-[#141923] border border-white/10 p-10 text-center text-sm text-[#8993A4]">
              Aún no hay equipos inscritos. Crea el primer equipo en el formulario superior.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.teams.map((t) => (
                <div key={t.id} className="rounded-2xl bg-[#141923] border border-white/10 p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    {editingTeamId === t.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const trimmed = editTeamName.trim();
                          if (trimmed.length < 2) {
                            onError('El nombre del equipo debe tener al menos 2 caracteres.');
                            return;
                          }
                          void runAdminAction(
                            `/api/admin/teams/${t.id}`,
                            'PATCH',
                            { displayName: trimmed, accentColor: editTeamAccent },
                            `Equipo actualizado a "${trimmed}".`,
                          );
                          setEditingTeamId(null);
                        }}
                        className="w-full space-y-3"
                      >
                        <div className="flex items-center gap-2.5">
                          <TeamLogo
                            name={editTeamName || t.displayName}
                            logoUrl={t.logoUrl}
                            accentColor={editTeamAccent}
                            size="md"
                          />
                          <input
                            required
                            minLength={2}
                            maxLength={80}
                            value={editTeamName}
                            onChange={(e) => setEditTeamName(e.target.value)}
                            placeholder="Nombre oficial del equipo"
                            className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B6FF32]"
                          />
                          <input
                            type="color"
                            value={editTeamAccent}
                            onChange={(e) => setEditTeamAccent(e.target.value)}
                            className="w-10 h-9 rounded-lg bg-[#090B10] border border-white/15 cursor-pointer shrink-0"
                            title="Color del equipo"
                          />
                        </div>
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            type="button"
                            onClick={() => setEditingTeamId(null)}
                            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#8993A4] hover:text-white cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            disabled={busy}
                            className="px-3.5 py-1.5 rounded-lg bg-[#B6FF32] text-[#090B10] text-xs font-semibold hover:brightness-105 cursor-pointer disabled:opacity-50"
                          >
                            Guardar cambios
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="flex items-center gap-3 min-w-0">
                          <TeamLogo
                            name={t.displayName}
                            logoUrl={t.logoUrl}
                            accentColor={t.accentColor}
                            size="md"
                          />
                          <div className="min-w-0">
                            <span className="font-display font-bold text-2xl text-white truncate block leading-tight">
                              {t.displayName}
                            </span>
                            <div className="flex items-center gap-2.5 mt-1">
                              <label className="inline-flex items-center gap-1 text-[11px] text-[#00D9FF] hover:underline cursor-pointer">
                                <Upload className="w-3 h-3" />
                                {t.logoUrl ? 'Cambiar escudo' : 'Subir escudo'}
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp,image/gif"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    e.target.value = '';
                                    if (f) void handleTeamLogoSelect(f, t.id);
                                  }}
                                />
                              </label>
                              {t.logoUrl && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void runAdminAction(
                                      `/api/admin/teams/${t.id}`,
                                      'PATCH',
                                      { logoUrl: '' },
                                      `Escudo de "${t.displayName}" eliminado.`,
                                    )
                                  }
                                  className="text-[11px] text-[#8993A4] hover:text-[#FF4757] cursor-pointer"
                                >
                                  Quitar
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                        {confirmDeleteTeamId === t.id ? (
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] text-[#8993A4]">¿Eliminar?</span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setConfirmDeleteTeamId(null);
                                void runAdminAction(
                                  `/api/admin/teams/${t.id}`,
                                  'DELETE',
                                  undefined,
                                  `Equipo "${t.displayName}" eliminado.`,
                                );
                              }}
                              className="px-2.5 py-1 rounded-md bg-[#FF4757] text-white text-xs font-semibold hover:brightness-110 cursor-pointer disabled:opacity-50"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmDeleteTeamId(null)}
                              className="px-2.5 py-1 rounded-md bg-white/10 text-[#8993A4] hover:text-white text-xs cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3 shrink-0">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setConfirmDeleteTeamId(null);
                                setEditingTeamId(t.id);
                                setEditTeamName(t.displayName);
                                setEditTeamAccent(t.accentColor);
                              }}
                              className="text-xs text-[#B6FF32] hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Editar
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setEditingTeamId(null);
                                setConfirmDeleteTeamId(t.id);
                              }}
                              className="text-xs text-[#FF4757] hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Eliminar
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                    {t.players.map((p) => (
                      <div key={p.id}>
                        {editingPlayerId === p.id ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const fn = editPFirst.trim();
                              if (fn.length < 2) {
                                onError('El nombre del jugador debe tener al menos 2 caracteres.');
                                return;
                              }
                              void runAdminAction(
                                `/api/admin/players/${p.id}`,
                                'PATCH',
                                {
                                  firstName: fn,
                                  lastName: editPLast.trim(),
                                  jerseyNumber: Math.min(99, Math.max(1, Number(editPNum) || 1)),
                                  preferredRole: editPRole,
                                },
                                `Jugador actualizado a "${editPLast.trim() ? `${fn} ${editPLast.trim()}` : fn}".`,
                              );
                              setEditingPlayerId(null);
                            }}
                            className="rounded-xl bg-[#090B10] border border-white/10 p-3 space-y-2.5"
                          >
                            <div className="text-[11px] font-medium text-[#B6FF32]">
                              Editar o sustituir jugador
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              <input
                                required
                                minLength={2}
                                maxLength={40}
                                placeholder="Nombre"
                                value={editPFirst}
                                onChange={(e) => setEditPFirst(e.target.value)}
                                className="px-2.5 py-2 rounded-lg bg-[#141923] border border-white/15 text-xs text-white focus:outline-none focus:border-[#B6FF32]"
                              />
                              <input
                                maxLength={60}
                                placeholder="Apellido (opcional)"
                                value={editPLast}
                                onChange={(e) => setEditPLast(e.target.value)}
                                className="px-2.5 py-2 rounded-lg bg-[#141923] border border-white/15 text-xs text-white focus:outline-none focus:border-[#B6FF32]"
                              />
                              <input
                                type="number"
                                min={1}
                                max={99}
                                placeholder="#"
                                value={editPNum}
                                onChange={(e) => setEditPNum(Number(e.target.value))}
                                className="px-2.5 py-2 rounded-lg bg-[#141923] border border-white/15 text-xs text-white font-mono-num"
                              />
                              <select
                                value={editPRole}
                                onChange={(e) =>
                                  setEditPRole(e.target.value as 'Ofensivo' | 'Defensivo' | 'Mixto')
                                }
                                className="px-2.5 py-2 rounded-lg bg-[#141923] border border-white/15 text-xs text-white"
                              >
                                <option value="Ofensivo">Ofensivo</option>
                                <option value="Defensivo">Defensivo</option>
                                <option value="Mixto">Mixto</option>
                              </select>
                            </div>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingPlayerId(null)}
                                className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 text-[11px] text-[#8993A4] hover:text-white cursor-pointer"
                              >
                                Cancelar
                              </button>
                              <button
                                type="submit"
                                disabled={busy}
                                className="px-3 py-1 rounded-md bg-[#B6FF32] text-[#090B10] text-[11px] font-semibold hover:brightness-105 cursor-pointer disabled:opacity-50"
                              >
                                Guardar
                              </button>
                            </div>
                          </form>
                        ) : (
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <PlayerAvatar
                                name={p.fullName}
                                photoUrl={p.photoUrl}
                                accentColor={t.accentColor}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="text-sm font-medium text-white truncate">{p.fullName}</div>
                                <div className="text-[11px] text-[#8993A4]">
                                  #{p.jerseyNumber} · {p.preferredRole}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setEditingPlayerId(p.id);
                                  setEditPFirst(p.firstName);
                                  setEditPLast(p.lastName);
                                  setEditPNum(p.jerseyNumber);
                                  setEditPRole(
                                    p.preferredRole === 'Defensivo' || p.preferredRole === 'Mixto'
                                      ? p.preferredRole
                                      : 'Ofensivo',
                                  );
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#B6FF32] border border-white/10 cursor-pointer disabled:opacity-50"
                                title="Editar nombre o sustituir jugador"
                              >
                                <Pencil className="w-3 h-3" />
                                Editar
                              </button>
                              <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-white border border-white/10 cursor-pointer">
                                <Upload className="w-3.5 h-3.5" />
                                Foto
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp,image/gif"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    e.target.value = '';
                                    if (f) void handlePhotoUpload(p.id, f);
                                  }}
                                />
                              </label>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: 6-JORNADA LEAGUE CALENDAR */}
      {tab === 'jornadas' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Auto generator */}
            <div className="rounded-2xl bg-[#141923] border border-white/10 p-6 space-y-4">
              <h3 className="font-display font-bold text-2xl text-white flex items-center gap-2">
                <Shuffle className="w-5 h-5 text-[#00D9FF]" />
                Generar Calendario Automático (6 Jornadas)
              </h3>
              <p className="text-sm text-[#8993A4] leading-relaxed">
                Distribuye automáticamente los cruces entre los {data.teams.length} equipos inscritos a lo largo de las 6 jornadas oficiales de la liga.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  disabled={busy || data.teams.length < 2}
                  onClick={() =>
                    void runAdminAction(
                      '/api/admin/league/generate',
                      'POST',
                      { tournamentId: data.activeTournament.id, shuffle: false },
                      'Calendario de 6 jornadas generado.',
                    )
                  }
                  className="px-5 py-2.5 rounded-lg bg-[#00D9FF] text-[#090B10] font-semibold text-sm hover:brightness-105 cursor-pointer disabled:opacity-40"
                >
                  Generar por orden
                </button>
                <button
                  type="button"
                  disabled={busy || data.teams.length < 2}
                  onClick={() =>
                    void runAdminAction(
                      '/api/admin/league/generate',
                      'POST',
                      { tournamentId: data.activeTournament.id, shuffle: true },
                      'Calendario de 6 jornadas sorteado.',
                    )
                  }
                  className="px-5 py-2.5 rounded-lg bg-white/10 text-white font-semibold text-sm hover:bg-white/15 cursor-pointer disabled:opacity-40"
                >
                  Sortear enfrentamientos
                </button>
              </div>
            </div>

            {/* Manual Match Scheduler */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const tA = newMatchTeamA || data.teams[0]?.id || 0;
                const tB = newMatchTeamB || data.teams[1]?.id || 0;
                if (!tA || !tB || tA === tB) {
                  onError('Selecciona dos equipos diferentes.');
                  return;
                }
                void runAdminAction(
                  '/api/admin/matches',
                  'POST',
                  {
                    tournamentId: data.activeTournament.id,
                    jornadaNumber: Number(newMatchJornada),
                    teamAId: tA,
                    teamBId: tB,
                    scheduledAt: new Date(newMatchDate).toISOString(),
                    refereeName: newMatchRef,
                  },
                  `Partido programado en Jornada ${newMatchJornada}.`,
                );
              }}
              className="rounded-2xl bg-[#141923] border border-white/10 p-6 space-y-4"
            >
              <h3 className="font-display font-bold text-2xl text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#B6FF32]" />
                Agregar Partido Manualmente
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#8993A4] mb-1">Jornada</label>
                  <select
                    value={newMatchJornada}
                    onChange={(e) => setNewMatchJornada(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                  >
                    {[1, 2, 3, 4, 5, 6].map((j) => (
                      <option key={j} value={j}>
                        Jornada {j}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#8993A4] mb-1">Fecha y hora</label>
                  <input
                    type="datetime-local"
                    value={newMatchDate}
                    onChange={(e) => setNewMatchDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#8993A4] mb-1">Equipo Local</label>
                  <select
                    value={newMatchTeamA || data.teams[0]?.id || ''}
                    onChange={(e) => setNewMatchTeamA(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                  >
                    {data.teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.displayName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#8993A4] mb-1">Equipo Visitante</label>
                  <select
                    value={newMatchTeamB || data.teams[1]?.id || ''}
                    onChange={(e) => setNewMatchTeamB(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                  >
                    {data.teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.displayName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <input
                placeholder="Árbitro oficial"
                value={newMatchRef}
                onChange={(e) => setNewMatchRef(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
              />
              <button
                type="submit"
                disabled={busy || data.teams.length < 2}
                className="w-full py-2.5 rounded-lg bg-[#B6FF32] text-[#090B10] font-semibold text-sm hover:brightness-105 cursor-pointer disabled:opacity-40"
              >
                Programar Partido
              </button>
            </form>
          </div>

          {data.matches.length > 0 && (
            <div className="rounded-2xl bg-[#141923] border border-white/10 p-6 space-y-3">
              <h4 className="font-display font-bold text-2xl text-white">Partidos Programados</h4>
              <div className="divide-y divide-white/[0.06]">
                {data.matches.map((m) => (
                  <div key={m.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div>
                      <span className="text-[#B6FF32] font-semibold mr-2">{m.roundName}</span>
                      <span className="text-white">
                        {m.teamAId ? teamMap.get(m.teamAId)?.displayName : 'TBD'} vs{' '}
                        {m.teamBId ? teamMap.get(m.teamBId)?.displayName : 'TBD'}
                      </span>
                      <span className="text-[#8993A4] text-xs ml-2">[{m.status}]</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void runAdminAction(
                          `/api/admin/matches/${m.id}`,
                          'DELETE',
                          undefined,
                          'Partido eliminado.',
                        )
                      }
                      className="text-xs text-[#FF4757] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Eliminar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LIVE MATCH CONSOLE */}
      {tab === 'partido' && (
        <div className="space-y-6">
          {data.matches.length === 0 ? (
            <div className="rounded-2xl bg-[#141923] border border-white/10 p-10 text-center text-sm text-[#8993A4]">
              Aún no hay partidos en el calendario. Ve a <strong className="text-white">Equipos y Jugadores</strong> y luego a <strong className="text-white">Calendario 6 Jornadas</strong> para crear los encuentros.
            </div>
          ) : (
            <>
              <div className="rounded-2xl bg-[#141923] border border-white/10 p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                  <div className="md:col-span-6">
                    <label className="block text-xs text-[#8993A4] mb-1.5">Seleccionar Partido</label>
                    <select
                      value={activeMatch?.id ?? ''}
                      onChange={(e) => {
                        const id = Number(e.target.value);
                        setMatchId(id);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                    >
                      {data.matches.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.roundName} · {m.teamAId ? teamMap.get(m.teamAId)?.displayName : 'TBD'} vs{' '}
                          {m.teamBId ? teamMap.get(m.teamBId)?.displayName : 'TBD'} [{m.status}]
                        </option>
                      ))}
                    </select>
                  </div>

                  {activeMatch && (
                    <div className="md:col-span-3">
                      <label className="block text-xs text-[#8993A4] mb-1.5">Estado Oficial</label>
                      <select
                        value={activeMatch.status}
                        disabled={busy}
                        onChange={(e) =>
                          void runAdminAction(
                            `/api/admin/matches/${activeMatch.id}`,
                            'PATCH',
                            { status: e.target.value },
                            `Estado del partido actualizado a ${e.target.value}.`,
                          )
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                      >
                        <option value="Programado">Programado</option>
                        <option value="En juego">En juego</option>
                        <option value="Finalizado">Finalizado</option>
                        <option value="Aplazado">Aplazado</option>
                      </select>
                    </div>
                  )}

                  {activeMatch && (
                    <div className="md:col-span-3 text-right">
                      <div className="text-xs text-[#8993A4]">Marcador actual</div>
                      <div className="font-mono-num font-bold text-3xl text-[#B6FF32]">
                        {activeMatch.scoreA} – {activeMatch.scoreB}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {activeMatch && teamA && teamB && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Register Goal */}
                  <div className="rounded-2xl bg-[#141923] border border-white/10 p-6 space-y-4">
                    <h3 className="font-display font-bold text-2xl text-white flex items-center gap-2">
                      <Target className="w-5 h-5 text-[#B6FF32]" />
                      Registrar Gol (Descuenta -10s a expulsiones)
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-[#8993A4] mb-1">Equipo</label>
                        <select
                          value={selectedGoalTeam?.id ?? ''}
                          onChange={(e) => {
                            setGoalTeamId(Number(e.target.value));
                            setScorerId(0);
                            setAssisterId(0);
                          }}
                          className="w-full px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                        >
                          <option value={teamA.id}>{teamA.displayName}</option>
                          <option value={teamB.id}>{teamB.displayName}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-[#8993A4] mb-1">Portería (lado largo)</label>
                        <select
                          value={goalZone}
                          onChange={(e) => setGoalZone(e.target.value as 'upper' | 'lower')}
                          className="w-full px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                        >
                          <option value="upper">Portería 1 (Izquierda)</option>
                          <option value="lower">Portería 2 (Derecha)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-[#8993A4] mb-1">Goleador</label>
                        <select
                          value={scorerId || selectedGoalTeam?.players[0]?.id || ''}
                          onChange={(e) => setScorerId(Number(e.target.value))}
                          className="w-full px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                        >
                          {(selectedGoalTeam?.players ?? []).map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.fullName}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-[#8993A4] mb-1">Asistencia (opcional)</label>
                        <select
                          value={assisterId}
                          onChange={(e) => setAssisterId(Number(e.target.value))}
                          className="w-full px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                        >
                          <option value={0}>Sin asistencia</option>
                          {(selectedGoalTeam?.players ?? []).map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.fullName}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        const tid = selectedGoalTeam?.id ?? teamA.id;
                        const sid = scorerId || selectedGoalTeam?.players[0]?.id || 0;
                        if (!sid) return;
                        void runAdminAction(
                          `/api/admin/matches/${activeMatch.id}/goals`,
                          'POST',
                          {
                            teamId: tid,
                            scorerId: sid,
                            assisterId: assisterId || null,
                            goalZone,
                            matchSecond: activeMatch.events.length * 45 + 60,
                          },
                          'Gol registrado y tabla actualizada.',
                        );
                      }}
                      className="w-full py-2.5 rounded-lg bg-[#B6FF32] text-[#090B10] font-semibold text-sm hover:brightness-105 cursor-pointer disabled:opacity-50"
                    >
                      Sumar Gol Oficial
                    </button>
                  </div>

                  {/* Register Red Card */}
                  <div className="rounded-2xl bg-[#141923] border border-white/10 p-6 space-y-4">
                    <h3 className="font-display font-bold text-2xl text-white flex items-center gap-2">
                      <AlertOctagon className="w-5 h-5 text-[#FF4757]" />
                      Registrar Tarjeta Roja (60 segundos)
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-[#8993A4] mb-1">Equipo</label>
                        <select
                          value={selectedRcTeam?.id ?? ''}
                          onChange={(e) => {
                            setRcTeamId(Number(e.target.value));
                            setRcPlayerId(0);
                          }}
                          className="w-full px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                        >
                          <option value={teamA.id}>{teamA.displayName}</option>
                          <option value={teamB.id}>{teamB.displayName}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-[#8993A4] mb-1">Jugador expulsado</label>
                        <select
                          value={rcPlayerId || selectedRcTeam?.players[0]?.id || ''}
                          onChange={(e) => setRcPlayerId(Number(e.target.value))}
                          className="w-full px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                        >
                          {(selectedRcTeam?.players ?? []).map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.fullName}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-[#8993A4] mb-1">Motivo oficial</label>
                      <input
                        type="text"
                        value={rcReason}
                        onChange={(e) => setRcReason(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        const tid = selectedRcTeam?.id ?? teamA.id;
                        const pid = rcPlayerId || selectedRcTeam?.players[0]?.id || 0;
                        if (!pid) return;
                        void runAdminAction(
                          `/api/admin/matches/${activeMatch.id}/red-cards`,
                          'POST',
                          {
                            teamId: tid,
                            playerId: pid,
                            reason: rcReason,
                            minuteSeconds: activeMatch.events.length * 45 + 90,
                          },
                          'Tarjeta roja registrada: cuenta regresiva de 60s iniciada.',
                        );
                      }}
                      className="w-full py-2.5 rounded-lg bg-[#FF4757] text-white font-semibold text-sm hover:brightness-110 cursor-pointer disabled:opacity-50"
                    >
                      Iniciar Expulsión de 60s
                    </button>
                  </div>
                </div>
              )}

              {activeMatch && activeMatch.suspensions.length > 0 && (
                <div className="rounded-2xl bg-[#141923] border border-white/10 p-6 space-y-4">
                  <h4 className="font-display font-bold text-2xl text-white">
                    Control de Suspensiones
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activeMatch.suspensions.map((s) => (
                      <div key={s.id} className="space-y-2">
                        <SuspensionCountdown
                          startedAt={s.startedAt}
                          initialSeconds={s.initialSeconds}
                          deductedSeconds={s.deductedSeconds}
                          isActive={s.isActive}
                          playerName={playerMap.get(s.playerId)?.fullName ?? 'Jugador'}
                          reason={s.reason}
                        />
                        <div className="flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() =>
                              void runAdminAction(
                                `/api/admin/suspensions/${s.id}`,
                                'PATCH',
                                { action: 'deduct10' },
                                'Se descontaron 10 segundos.',
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#B6FF32] border border-white/10 cursor-pointer"
                          >
                            -10s
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void runAdminAction(
                                `/api/admin/suspensions/${s.id}`,
                                'PATCH',
                                { action: 'complete' },
                                'Jugador habilitado.',
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#36E58C] border border-white/10 cursor-pointer"
                          >
                            Habilitar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void runAdminAction(
                                `/api/admin/suspensions/${s.id}`,
                                'PATCH',
                                { action: 'reset60' },
                                'Reiniciada a 60s.',
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#8993A4] border border-white/10 cursor-pointer"
                          >
                            Reiniciar 60s
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeMatch && activeMatch.goals.length > 0 && (
                <div className="rounded-2xl bg-[#141923] border border-white/10 p-6">
                  <h4 className="font-display font-bold text-2xl text-white mb-4">
                    Corrección de Goles Registrados
                  </h4>
                  <div className="divide-y divide-white/[0.06]">
                    {activeMatch.goals.map((g) => (
                      <div key={g.id} className="py-2.5 flex items-center justify-between text-sm">
                        <span className="text-white">
                          {playerMap.get(g.scorerId)?.fullName ?? 'Jugador'}{' '}
                          <span className="text-[#8993A4] text-xs">
                            ({teamMap.get(g.teamId)?.displayName} ·{' '}
                            {g.goalZone === 'upper' ? 'Portería 1' : 'Portería 2'})
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void runAdminAction(
                              `/api/admin/matches/${activeMatch.id}/goals/${g.id}`,
                              'DELETE',
                              undefined,
                              'Gol revertido y marcador actualizado.',
                            )
                          }
                          className="inline-flex items-center gap-1 text-xs text-[#FF4757] hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Revertir
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 4: REGISTRATIONS & PAYMENTS (CUP) */}
      {tab === 'pagos' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl bg-[#141923] border border-white/10 p-5">
              <div className="text-xs text-[#8993A4]">
                Total esperado ({data.activeTournament.entryFeeTeamUsd.toLocaleString('es-ES')} CUP/equipo)
              </div>
              <div className="font-mono-num font-bold text-3xl text-white mt-1">
                {data.finance.totalExpectedUsd.toLocaleString('es-ES')} CUP
              </div>
            </div>
            <div className="rounded-xl bg-[#141923] border border-white/10 p-5">
              <div className="text-xs text-[#8993A4]">Total recaudado</div>
              <div className="font-mono-num font-bold text-3xl text-[#36E58C] mt-1">
                {data.finance.totalCollectedUsd.toLocaleString('es-ES')} CUP
              </div>
            </div>
            <div className="rounded-xl bg-[#141923] border border-white/10 p-5">
              <div className="text-xs text-[#8993A4]">Saldo pendiente</div>
              <div className="font-mono-num font-bold text-3xl text-[#FF4757] mt-1">
                {data.finance.totalOutstandingUsd.toLocaleString('es-ES')} CUP
              </div>
            </div>
          </div>

          {/* Configure League Registration Fees in CUP */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runAdminAction(
                `/api/admin/tournaments/${data.activeTournament.id}/fees`,
                'PATCH',
                {
                  entryFeeTeamUsd: Math.max(0, Math.round(Number(feeTeamCup) || 0)),
                  entryFeePlayerUsd: Math.max(0, Math.round(Number(feePlayerCup) || 0)),
                  syncExisting: true,
                },
                'Precios de inscripción en CUP actualizados.',
              );
            }}
            className="rounded-2xl bg-[#141923] border border-white/10 p-6 flex flex-col md:flex-row md:items-end gap-4"
          >
            <div className="flex-1">
              <label className="block text-xs text-[#8993A4] mb-1">
                Cuota por equipo (CUP)
              </label>
              <input
                type="number"
                min={0}
                value={feeTeamCup}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setFeeTeamCup(val);
                  setFeePlayerCup(Math.round(val / 2));
                }}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white font-mono-num"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs text-[#8993A4] mb-1">
                Cuota por jugador (CUP)
              </label>
              <input
                type="number"
                min={0}
                value={feePlayerCup}
                onChange={(e) => setFeePlayerCup(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white font-mono-num"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-lg bg-[#B6FF32] text-[#090B10] font-semibold text-sm hover:brightness-105 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              Actualizar Precios (CUP)
            </button>
          </form>

          {data.registrations.length === 0 ? (
            <div className="rounded-2xl bg-[#141923] border border-white/10 p-10 text-center text-sm text-[#8993A4]">
              Inscribe primero los equipos para gestionar sus cuotas de{' '}
              {data.activeTournament.entryFeeTeamUsd.toLocaleString('es-ES')} CUP (
              {data.activeTournament.entryFeePlayerUsd.toLocaleString('es-ES')} CUP por jugador).
            </div>
          ) : (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const reg = data.registrations.find((r) => r.id === (payRegId || data.registrations[0]?.id));
                  if (!reg) return;
                  void runAdminAction(
                    '/api/admin/payments',
                    'POST',
                    {
                      registrationId: reg.id,
                      teamId: reg.teamId,
                      payerName: payName || reg.teamName,
                      amountUsd: Math.max(1, Math.round(Number(payAmount) || 1)),
                      status: payStatus,
                      method: payMethod,
                    },
                    'Pago en CUP registrado correctamente.',
                  );
                  setPayName('');
                }}
                className="rounded-2xl bg-[#141923] border border-white/10 p-6 space-y-4"
              >
                <h3 className="font-display font-bold text-2xl text-white flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-[#36E58C]" />
                  Registrar Pago (CUP)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <select
                    value={payRegId || data.registrations[0]?.id || ''}
                    onChange={(e) => setPayRegId(Number(e.target.value))}
                    className="px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                  >
                    {data.registrations.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.teamName} ({r.outstandingUsd.toLocaleString('es-ES')} CUP pend.)
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder="Pagador (Jugador)"
                    value={payName}
                    onChange={(e) => setPayName(e.target.value)}
                    className="px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="Monto en CUP"
                    value={payAmount}
                    onChange={(e) => setPayAmount(Number(e.target.value))}
                    className="px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white font-mono-num"
                  />
                  <select
                    value={payMethod}
                    onChange={(e) =>
                      setPayMethod(
                        e.target.value as
                          | 'Efectivo'
                          | 'Transferencia'
                          | 'Transfermóvil'
                          | 'EnZona'
                          | 'Tarjeta'
                          | 'Zelle',
                      )
                    }
                    className="px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                  >
                    <option value="Efectivo">Efectivo</option>
                    <option value="Transferencia">Transferencia</option>
                    <option value="Transfermóvil">Transfermóvil</option>
                    <option value="EnZona">EnZona</option>
                    <option value="Tarjeta">Tarjeta</option>
                  </select>
                  <select
                    value={payStatus}
                    onChange={(e) => setPayStatus(e.target.value as 'Pagado' | 'Pendiente')}
                    className="px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
                  >
                    <option value="Pagado">Pagado</option>
                    <option value="Pendiente">Pendiente</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 rounded-lg bg-[#36E58C] text-[#090B10] font-semibold text-sm cursor-pointer disabled:opacity-50"
                >
                  Guardar Pago
                </button>
              </form>

              <div className="rounded-2xl bg-[#141923] border border-white/10 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#0E131D] border-b border-white/10 text-xs text-[#8993A4]">
                      <tr>
                        <th className="py-3 px-4">Equipo</th>
                        <th className="py-3 px-4 text-right">Cuota (CUP)</th>
                        <th className="py-3 px-4 text-right">Pagado (CUP)</th>
                        <th className="py-3 px-4 text-right">Pendiente (CUP)</th>
                        <th className="py-3 px-4">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] font-mono-num">
                      {data.registrations.map((r) => (
                        <tr key={r.id}>
                          <td className="py-3 px-4 font-sans font-semibold text-white">{r.teamName}</td>
                          <td className="py-3 px-4 text-right text-[#8993A4]">
                            {r.teamFeeUsd.toLocaleString('es-ES')} CUP
                          </td>
                          <td className="py-3 px-4 text-right text-[#36E58C]">
                            {r.paidUsd.toLocaleString('es-ES')} CUP
                          </td>
                          <td className="py-3 px-4 text-right text-[#FF4757]">
                            {r.outstandingUsd.toLocaleString('es-ES')} CUP
                          </td>
                          <td
                            className="py-3 px-4 font-sans text-xs font-semibold"
                            style={{
                              color:
                                r.status === 'Pagado'
                                  ? '#36E58C'
                                  : r.status === 'Parcial'
                                    ? '#FFB800'
                                    : '#FF4757',
                            }}
                          >
                            {r.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {data.registrations.some((r) => r.payments.length > 0) && (
                <div className="rounded-2xl bg-[#141923] border border-white/10 p-6 space-y-3">
                  <h4 className="font-display font-bold text-2xl text-white">
                    Historial de Pagos Registrados (CUP)
                  </h4>
                  <div className="divide-y divide-white/[0.06]">
                    {data.registrations.flatMap((r) =>
                      r.payments.map((p) => (
                        <div
                          key={p.id}
                          className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                        >
                          <div>
                            <span className="text-white font-semibold">{p.payerName}</span>
                            <span className="text-[#8993A4] text-xs ml-2">
                              {r.teamName} · {p.method} · {p.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="font-mono-num font-bold text-[#36E58C]">
                              {p.amountUsd.toLocaleString('es-ES')} CUP
                            </span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void runAdminAction(
                                  `/api/admin/payments/${p.id}`,
                                  'DELETE',
                                  undefined,
                                  'Pago eliminado.',
                                )
                              }
                              className="text-xs text-[#FF4757] hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Eliminar
                            </button>
                          </div>
                        </div>
                      )),
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 5: LEAGUE & MVP SETTINGS */}
      {tab === 'ajustes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-[#141923] border border-white/10 p-6 space-y-4">
            <h3 className="font-display font-bold text-2xl text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-[#B6FF32]" />
              Fórmula de Jugador de la Liga (JMV)
            </h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <label className="block text-xs text-[#8993A4] mb-1">Puntos por Gol</label>
                <input
                  type="number"
                  step="0.5"
                  value={wGoal}
                  onChange={(e) => setWGoal(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-white font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs text-[#8993A4] mb-1">Puntos por Asistencia</label>
                <input
                  type="number"
                  step="0.5"
                  value={wAssist}
                  onChange={(e) => setWAssist(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-white font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs text-[#8993A4] mb-1">Valla invicta</label>
                <input
                  type="number"
                  step="0.5"
                  value={wClean}
                  onChange={(e) => setWClean(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-white font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs text-[#8993A4] mb-1">Puntos por Victoria</label>
                <input
                  type="number"
                  step="0.5"
                  value={wWin}
                  onChange={(e) => setWWin(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-white font-mono-num"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void runAdminAction(
                  '/api/admin/settings',
                  'PATCH',
                  {
                    tournamentId: data.activeTournament.id,
                    mvpWeightGoal: wGoal,
                    mvpWeightAssist: wAssist,
                    mvpWeightCleanSheet: wClean,
                    mvpWeightWin: wWin,
                    autoAdvanceBracket: false,
                  },
                  'Ponderaciones guardadas.',
                )
              }
              className="px-5 py-2.5 rounded-lg bg-[#B6FF32] text-[#090B10] font-semibold text-sm cursor-pointer"
            >
              Guardar Ponderaciones
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runAdminAction(
                '/api/admin/tournaments',
                'POST',
                {
                  name: newLName,
                  season: newLSeason,
                  location: newLLoc,
                  entryFeeTeamUsd: Math.max(0, Math.round(Number(newLFeeTeam) || 0)),
                  entryFeePlayerUsd: Math.max(0, Math.round(Number(newLFeePlayer) || 0)),
                  setActive: true,
                },
                'Nueva liga de 6 jornadas creada y activada.',
              );
              setNewLName('');
            }}
            className="rounded-2xl bg-[#141923] border border-white/10 p-6 space-y-4"
          >
            <h3 className="font-display font-bold text-2xl text-white">Crear Nueva Liga (6 Jornadas)</h3>
            <input
              required
              placeholder="Nombre de la liga (Ej: Liga Clausura 2027)"
              value={newLName}
              onChange={(e) => setNewLName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                placeholder="Temporada"
                value={newLSeason}
                onChange={(e) => setNewLSeason(e.target.value)}
                className="px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
              />
              <input
                placeholder="Sede"
                value={newLLoc}
                onChange={(e) => setNewLLoc(e.target.value)}
                className="px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#8993A4] mb-1">Cuota equipo (CUP)</label>
                <input
                  type="number"
                  min={0}
                  value={newLFeeTeam}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setNewLFeeTeam(val);
                    setNewLFeePlayer(Math.round(val / 2));
                  }}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs text-[#8993A4] mb-1">Cuota jugador (CUP)</label>
                <input
                  type="number"
                  min={0}
                  value={newLFeePlayer}
                  onChange={(e) => setNewLFeePlayer(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white font-mono-num"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-lg bg-[#00D9FF] text-[#090B10] font-semibold text-sm cursor-pointer"
            >
              Crear Liga
            </button>
          </form>
        </div>
      )}

      {/* TAB 6: AUDIT LOG */}
      {tab === 'auditoria' && (
        <div className="rounded-2xl bg-[#141923] border border-white/10 p-6">
          <h3 className="font-display font-bold text-2xl text-white mb-5 flex items-center gap-2">
            <History className="w-5 h-5 text-[#00D9FF]" />
            Historial de Auditoría
          </h3>
          {data.auditLogs.length === 0 ? (
            <p className="text-sm text-[#8993A4] py-4">Sin registros de actividad todavía.</p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {data.auditLogs.map((a) => (
                <div key={a.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-sm text-white">{a.summary}</div>
                    <div className="text-xs text-[#8993A4] mt-0.5">
                      {a.action} · {a.adminEmail}
                    </div>
                  </div>
                  <div className="text-xs font-mono-num text-[#8993A4] shrink-0">
                    {new Date(a.createdAt).toLocaleString('es-ES', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
