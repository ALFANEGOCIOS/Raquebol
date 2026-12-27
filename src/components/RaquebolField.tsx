import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, RotateCcw, Crosshair, Flower2, Shield, Sparkles } from 'lucide-react';
import type { MatchItem, TeamRecord } from '../shared/types.ts';
import { AnimatedCounter } from './MotionSystem.tsx';

interface RaquebolFieldProps {
  teamA?: TeamRecord | null;
  teamB?: TeamRecord | null;
  match?: MatchItem | null;
  interactiveDemo?: boolean;
  onGoalSimulated?: (zone: 'upper' | 'lower') => void;
}

type FieldZoneKey = 'goal_1' | 'goal_2' | 'flowers' | 'bay_mid' | 'bay_low' | 'center' | null;

const ZONE_INFO: Record<
  Exclude<FieldZoneKey, null>,
  { title: string; subtitle: string; detail: string; accent: string }
> = {
  goal_1: {
    title: 'Portería 1 · Lado Largo (Izquierda)',
    subtitle: 'Paralela sobre el lateral largo del terreno',
    detail:
      'Ubicada en paralelo junto a la Portería 2 a lo largo del lado más largo de la cancha de concreto. Permite ángulos amplios y remates cruzados de alta velocidad.',
    accent: '#B6FF32',
  },
  goal_2: {
    title: 'Portería 2 · Lado Largo (Derecha)',
    subtitle: 'Paralela sobre el lateral largo del terreno',
    detail:
      'Alineada en paralelo con la Portería 1 sobre el mismo lado largo del terreno. Premia el juego de banda y los cambios rápidos de orientación.',
    accent: '#00D9FF',
  },
  flowers: {
    title: 'División Superior · Jardín de Flores',
    subtitle: 'Sección 1 de la estructura central única',
    detail:
      'La sección superior de la estructura rectangular situada entre las dos porterías del lado largo alberga flores naturales, manteniendo la identidad original de la cancha.',
    accent: '#FF6B6B',
  },
  bay_mid: {
    title: 'División Intermedia · Área Técnica',
    subtitle: 'Sección 2 de la estructura central única',
    detail:
      'Compartimento intermedio integrado en la misma estructura rectangular entre ambos arcos paralelos sobre el lado largo.',
    accent: '#8993A4',
  },
  bay_low: {
    title: 'División Inferior · Zona de Servicio',
    subtitle: 'Sección 3 de la estructura central única',
    detail:
      'Tercera división interna que completa el bloque central único entre las dos porterías del lateral largo.',
    accent: '#36E58C',
  },
  center: {
    title: 'Punto de Saque Central',
    subtitle: 'Inicio oficial de cada partido',
    detail:
      'El encuentro comienza desde el centro del rectángulo de concreto con ambos dúos listos y señalización arbitral.',
    accent: '#FFFFFF',
  },
};

export const RaquebolField: React.FC<RaquebolFieldProps> = ({
  teamA,
  teamB,
  match,
  interactiveDemo = true,
  onGoalSimulated,
}) => {
  const [selectedZone, setSelectedZone] = useState<FieldZoneKey>('goal_1');
  const [demoScoreA, setDemoScoreA] = useState(match?.scoreA ?? 0);
  const [demoScoreB, setDemoScoreB] = useState(match?.scoreB ?? 0);
  const [ballState, setBallState] = useState<{
    shooting: boolean;
    target: 'upper' | 'lower';
    scorerName: string;
    key: number;
  }>({ shooting: false, target: 'upper', scorerName: '', key: 0 });
  const [goalBanner, setGoalBanner] = useState<{
    visible: boolean;
    zone: 'upper' | 'lower';
    teamName: string;
    accent: string;
  } | null>(null);

  useEffect(() => {
    if (match) {
      setDemoScoreA(match.scoreA);
      setDemoScoreB(match.scoreB);
    }
  }, [match?.id, match?.scoreA, match?.scoreB]);

  const labelTeamA = teamA?.displayName ?? 'Local';
  const labelTeamB = teamB?.displayName ?? 'Visitante';

  const triggerShot = useCallback(
    (zone: 'upper' | 'lower') => {
      const isGoal1 = zone === 'upper';
      const tName = isGoal1 ? labelTeamA : labelTeamB;
      const accent = isGoal1 ? teamA?.accentColor ?? '#B6FF32' : teamB?.accentColor ?? '#00D9FF';

      setSelectedZone(isGoal1 ? 'goal_1' : 'goal_2');
      setBallState((prev) => ({
        shooting: true,
        target: zone,
        scorerName: tName,
        key: prev.key + 1,
      }));

      window.setTimeout(() => {
        if (!match) {
          if (isGoal1) setDemoScoreA((s) => s + 1);
          else setDemoScoreB((s) => s + 1);
        }
        setGoalBanner({ visible: true, zone, teamName: tName, accent });
        onGoalSimulated?.(zone);
      }, 620);

      window.setTimeout(() => {
        setGoalBanner(null);
        setBallState((prev) => ({ ...prev, shooting: false }));
      }, 2200);
    },
    [labelTeamA, labelTeamB, teamA, teamB, match, onGoalSimulated],
  );

  const activeInfo = selectedZone ? ZONE_INFO[selectedZone] : null;

  // Shot trajectories from lower concrete court UP into parallel long-side goals
  const targetX = ballState.target === 'upper' ? 235 : 725;
  const startX = ballState.target === 'upper' ? 395 : 565;
  const startY = 395;
  const targetY = 74;
  const ctrlX = ballState.target === 'upper' ? 275 : 685;
  const shotPath = `M ${startX} ${startY} Q ${ctrlX} 215, ${targetX} ${targetY}`;

  return (
    <div className="w-full rounded-2xl bg-[#141923] border border-white/10 overflow-hidden">
      {/* Top Broadcast Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-white/10 bg-[#0E131D]/90">
        <div className="flex items-center gap-4 min-w-0">
          <span className="font-display font-bold text-lg tracking-wide text-white whitespace-nowrap">
            Cancha Oficial de Concreto
          </span>
          <span className="text-xs text-[#8993A4] hidden sm:inline">
            2 porterías paralelas en el lado largo · Estructura central de 3 divisiones
          </span>
        </div>

        {/* Scoreboard Counter */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-white">
            <span
              className="w-2.5 h-2.5 rounded-sm shrink-0"
              style={{ backgroundColor: teamA?.accentColor ?? '#B6FF32' }}
            />
            <span className="hidden sm:inline truncate max-w-[140px]">{labelTeamA}</span>
            <AnimatedCounter
              value={match ? match.scoreA : demoScoreA}
              className="text-xl font-bold text-[#B6FF32]"
            />
          </div>
          <span className="text-[#8993A4] font-mono-num text-sm">–</span>
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-white">
            <AnimatedCounter
              value={match ? match.scoreB : demoScoreB}
              className="text-xl font-bold text-[#00D9FF]"
            />
            <span className="hidden sm:inline truncate max-w-[140px]">{labelTeamB}</span>
            <span
              className="w-2.5 h-2.5 rounded-sm shrink-0"
              style={{ backgroundColor: teamB?.accentColor ?? '#00D9FF' }}
            />
          </div>
        </div>
      </div>

      {/* Main Architectural Top-Down Concrete SVG Viewport */}
      <div className="relative w-full bg-[#090B10] p-3 sm:p-5">
        <div className="relative w-full aspect-[16/9] max-h-[540px] mx-auto rounded-xl overflow-hidden border border-white/10 shadow-[inset_0_2px_40px_rgba(0,0,0,0.8)]">
          <svg
            viewBox="0 0 960 520"
            className="w-full h-full block select-none"
            role="img"
            aria-label="Cancha oficial de RAQUEBOL sobre concreto con dos porterías paralelas ubicadas a lo largo del lado largo superior y una única estructura rectangular de tres divisiones entre ambas porterías con flores en su sección superior"
          >
            <defs>
              <filter id="concreteNoiseLong" x="0%" y="0%" width="100%" height="100%">
                <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="4" stitchTiles="stitch" result="noise" />
                <feColorMatrix type="saturate" values="0" in="noise" result="mono" />
                <feComponentTransfer in="mono" result="soft">
                  <feFuncA type="linear" slope="0.16" />
                </feComponentTransfer>
                <feBlend mode="overlay" in="SourceGraphic" in2="soft" />
              </filter>

              <linearGradient id="concreteSlabLong" x1="0" y1="100" x2="960" y2="470" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#3B4048" />
                <stop offset="50%" stopColor="#484F5A" />
                <stop offset="100%" stopColor="#343942" />
              </linearGradient>

              <linearGradient id="concreteApronLong" x1="0" y1="0" x2="0" y2="520" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#1A1F29" />
                <stop offset="100%" stopColor="#222833" />
              </linearGradient>

              <linearGradient id="goalGlow1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#B6FF32" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#B6FF32" stopOpacity="0.02" />
              </linearGradient>

              <linearGradient id="goalGlow2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00D9FF" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#00D9FF" stopOpacity="0.02" />
              </linearGradient>

              <pattern id="goalMeshLong" width="9" height="9" patternUnits="userSpaceOnUse">
                <path d="M 9 0 L 0 0 0 9" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="0.8" />
              </pattern>

              <filter id="structShadowLong" x="-15%" y="-15%" width="140%" height="140%">
                <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000000" floodOpacity="0.55" />
              </filter>
              <filter id="ballShadowLong" x="-40%" y="-40%" width="180%" height="180%">
                <feDropShadow dx="3" dy="8" stdDeviation="3.5" floodColor="#000000" floodOpacity="0.55" />
              </filter>
            </defs>

            {/* Outer Concrete Apron (NO GRASS!) */}
            <rect x="0" y="0" width="960" height="520" fill="url(#concreteApronLong)" />
            <g stroke="rgba(255,255,255,0.04)" strokeWidth="1">
              <line x1="0" y1="130" x2="960" y2="130" />
              <line x1="0" y1="260" x2="960" y2="260" />
              <line x1="0" y1="390" x2="960" y2="390" />
              <line x1="160" y1="0" x2="160" y2="520" />
              <line x1="320" y1="0" x2="320" y2="520" />
              <line x1="480" y1="0" x2="480" y2="520" />
              <line x1="640" y1="0" x2="640" y2="520" />
              <line x1="800" y1="0" x2="800" y2="520" />
            </g>

            {/* Floodlight Wash */}
            <ellipse cx="480" cy="280" rx="440" ry="200" fill="#FFFFFF" fillOpacity="0.03" />

            {/* =====================================================
                MAIN RECTANGULAR CONCRETE COURT
                LONG SIDE = HORIZONTAL (848px)
                SHORT SIDE = VERTICAL (354px)
                ===================================================== */}
            <g filter="url(#concreteNoiseLong)">
              <rect
                x="56"
                y="114"
                width="848"
                height="354"
                rx="4"
                fill="url(#concreteSlabLong)"
                stroke="#697487"
                strokeWidth="2"
              />
            </g>

            {/* Subtle concrete variations */}
            <g opacity="0.22">
              <ellipse cx="210" cy="250" rx="105" ry="58" fill="#282C33" />
              <ellipse cx="720" cy="340" rx="120" ry="54" fill="#5A6270" />
              <ellipse cx="480" cy="295" rx="150" ry="70" fill="#2F343D" />
              <ellipse cx="320" cy="400" rx="85" ry="36" fill="#535A66" />
            </g>

            {/* Concrete expansion joints */}
            <g stroke="#2C313A" strokeWidth="1.3" opacity="0.72">
              <line x1="268" y1="114" x2="268" y2="468" />
              <line x1="480" y1="114" x2="480" y2="468" />
              <line x1="692" y1="114" x2="692" y2="468" />
              <line x1="56" y1="232" x2="904" y2="232" />
              <line x1="56" y1="350" x2="904" y2="350" />
            </g>

            {/* Painted Chalk Court Markings */}
            <g stroke="rgba(255,255,255,0.84)" strokeWidth="3" fill="none">
              <rect x="64" y="122" width="832" height="338" />
              {/* Half-court line perpendicular to the long edge */}
              <line x1="480" y1="122" x2="480" y2="460" strokeOpacity="0.4" strokeDasharray="8 6" />
              {/* Center Kickoff Circle */}
              <circle
                cx="480"
                cy="291"
                r="52"
                strokeOpacity={selectedZone === 'center' ? 1 : 0.65}
                stroke={selectedZone === 'center' ? '#B6FF32' : '#FFFFFF'}
              />
              {/* Approach arcs directly in front of the TWO PARALLEL GOALS along the LONG side */}
              <path d="M 145 122 A 90 90 0 0 0 325 122" strokeOpacity="0.62" />
              <path d="M 635 122 A 90 90 0 0 0 815 122" strokeOpacity="0.62" />
            </g>

            {/* Clickable Center Kickoff Spot */}
            <g onClick={() => setSelectedZone('center')} className="cursor-pointer">
              <circle cx="480" cy="291" r="24" fill="transparent" />
              <circle cx="480" cy="291" r="6" fill="#FFFFFF" />
              <circle cx="480" cy="291" r="11" fill="none" stroke="#B6FF32" strokeWidth="1.5" strokeOpacity="0.7" />
            </g>

            {/* =====================================================
                GOAL 1: PARALLEL ON LONG SIDE (UPPER-LEFT)
                ===================================================== */}
            <g
              onClick={() => triggerShot('upper')}
              className="cursor-pointer"
              role="button"
              aria-label="Disparar a Portería 1 en el lado largo"
            >
              <rect
                x="145"
                y="122"
                width="180"
                height="48"
                fill="url(#goalGlow1)"
                opacity={ballState.target === 'upper' && ballState.shooting ? 1 : 0.45}
              />
              <rect
                x="145"
                y="58"
                width="180"
                height="64"
                fill="url(#goalMeshLong)"
                stroke="#B6FF32"
                strokeWidth="3.5"
              />
              <circle cx="145" cy="122" r="5" fill="#FFFFFF" stroke="#090B10" strokeWidth="1.5" />
              <circle cx="325" cy="122" r="5" fill="#FFFFFF" stroke="#090B10" strokeWidth="1.5" />
              <text
                x="235"
                y="95"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="12"
                fontWeight="700"
                className="font-mono-num"
              >
                PORTERÍA 1
              </text>
              <AnimatePresence>
                {goalBanner?.zone === 'upper' && (
                  <motion.rect
                    key="flash-g1"
                    x="145"
                    y="58"
                    width="180"
                    height="64"
                    fill="#B6FF32"
                    initial={{ opacity: 0.78 }}
                    animate={{ opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.7 }}
                  />
                )}
              </AnimatePresence>
            </g>

            {/* =====================================================
                ONE SINGLE RECTANGULAR STRUCTURE BETWEEN BOTH GOALS
                ON THE LONG SIDE, WITH 3 INTERNAL DIVISIONS
                UPPER DIVISION = FLOWERS
                ===================================================== */}
            <g filter="url(#structShadowLong)">
              <rect
                x="358"
                y="26"
                width="244"
                height="96"
                rx="3"
                fill="#202632"
                stroke="#8A96AA"
                strokeWidth="3"
              />

              {/* DIVISION 1 (UPPER SECTION): FLOWERS PLANTER */}
              <g onClick={() => setSelectedZone('flowers')} className="cursor-pointer">
                <rect
                  x="362"
                  y="30"
                  width="236"
                  height="30"
                  fill="#2C221B"
                  stroke={selectedZone === 'flowers' ? '#FF6B6B' : '#586274'}
                  strokeWidth={selectedZone === 'flowers' ? 2.5 : 1.2}
                />
                {/* Foliage & flowers spread across the upper section */}
                <g>
                  <circle cx="384" cy="45" r="8" fill="#2E6B3E" />
                  <circle cx="412" cy="43" r="9" fill="#37824B" />
                  <circle cx="445" cy="46" r="9" fill="#2B5E37" />
                  <circle cx="480" cy="44" r="10" fill="#3A874F" />
                  <circle cx="515" cy="46" r="9" fill="#265432" />
                  <circle cx="548" cy="43" r="9" fill="#317041" />
                  <circle cx="576" cy="45" r="8" fill="#2E6B3E" />
                </g>
                <g>
                  <circle cx="388" cy="43" r="4" fill="#FF6B6B" />
                  <circle cx="388" cy="43" r="1.4" fill="#FFE66D" />
                  <circle cx="416" cy="46" r="4.2" fill="#F472B6" />
                  <circle cx="416" cy="46" r="1.4" fill="#FFFFFF" />
                  <circle cx="448" cy="42" r="4" fill="#FFB800" />
                  <circle cx="448" cy="42" r="1.3" fill="#FFF3C4" />
                  <circle cx="482" cy="45" r="4.4" fill="#FFFFFF" />
                  <circle cx="482" cy="45" r="1.5" fill="#FFB800" />
                  <circle cx="516" cy="43" r="4" fill="#FF6B6B" />
                  <circle cx="516" cy="43" r="1.4" fill="#FFE66D" />
                  <circle cx="548" cy="46" r="4.2" fill="#B6FF32" />
                  <circle cx="548" cy="46" r="1.3" fill="#202632" />
                  <circle cx="574" cy="42" r="3.8" fill="#F472B6" />
                  <circle cx="574" cy="42" r="1.3" fill="#FFFFFF" />
                </g>
              </g>

              {/* Divider wall #1 */}
              <line x1="358" y1="62" x2="602" y2="62" stroke="#9AA6B8" strokeWidth="3" />

              {/* DIVISION 2 (MIDDLE SECTION): ARCHITECTURAL BAY */}
              <g onClick={() => setSelectedZone('bay_mid')} className="cursor-pointer">
                <rect
                  x="362"
                  y="64"
                  width="236"
                  height="26"
                  fill="#2C3442"
                  stroke={selectedZone === 'bay_mid' ? '#00D9FF' : '#586274'}
                  strokeWidth={selectedZone === 'bay_mid' ? 2.5 : 1.2}
                />
                <rect x="380" y="70" width="200" height="14" rx="2" fill="#1F2530" stroke="#626F84" strokeWidth="1" />
                <line x1="395" y1="77" x2="565" y2="77" stroke="#8993A4" strokeWidth="1.5" strokeOpacity="0.6" />
              </g>

              {/* Divider wall #2 */}
              <line x1="358" y1="92" x2="602" y2="92" stroke="#9AA6B8" strokeWidth="3" />

              {/* DIVISION 3 (LOWER SECTION): SERVICE BAY */}
              <g onClick={() => setSelectedZone('bay_low')} className="cursor-pointer">
                <rect
                  x="362"
                  y="94"
                  width="236"
                  height="24"
                  fill="#262D3A"
                  stroke={selectedZone === 'bay_low' ? '#36E58C' : '#586274'}
                  strokeWidth={selectedZone === 'bay_low' ? 2.5 : 1.2}
                />
                <rect x="380" y="100" width="200" height="12" rx="2" fill="#1A2029" stroke="#536073" strokeWidth="1" />
                <line x1="480" y1="100" x2="480" y2="112" stroke="#536073" strokeWidth="1" />
                <circle cx="430" cy="106" r="2.6" fill="#36E58C" fillOpacity="0.6" />
                <circle cx="530" cy="106" r="2.6" fill="#8993A4" fillOpacity="0.6" />
              </g>
            </g>

            {/* =====================================================
                GOAL 2: PARALLEL ON LONG SIDE (UPPER-RIGHT)
                ===================================================== */}
            <g
              onClick={() => triggerShot('lower')}
              className="cursor-pointer"
              role="button"
              aria-label="Disparar a Portería 2 en el lado largo"
            >
              <rect
                x="635"
                y="122"
                width="180"
                height="48"
                fill="url(#goalGlow2)"
                opacity={ballState.target === 'lower' && ballState.shooting ? 1 : 0.45}
              />
              <rect
                x="635"
                y="58"
                width="180"
                height="64"
                fill="url(#goalMeshLong)"
                stroke="#00D9FF"
                strokeWidth="3.5"
              />
              <circle cx="635" cy="122" r="5" fill="#FFFFFF" stroke="#090B10" strokeWidth="1.5" />
              <circle cx="815" cy="122" r="5" fill="#FFFFFF" stroke="#090B10" strokeWidth="1.5" />
              <text
                x="725"
                y="95"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="12"
                fontWeight="700"
                className="font-mono-num"
              >
                PORTERÍA 2
              </text>
              <AnimatePresence>
                {goalBanner?.zone === 'lower' && (
                  <motion.rect
                    key="flash-g2"
                    x="635"
                    y="58"
                    width="180"
                    height="64"
                    fill="#00D9FF"
                    initial={{ opacity: 0.78 }}
                    animate={{ opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.7 }}
                  />
                )}
              </AnimatePresence>
            </g>

            {/* Subtle Player Position Markers (2v2) */}
            <g>
              <circle cx="385" cy="395" r="15" fill="#090B10" stroke={teamA?.accentColor ?? '#B6FF32'} strokeWidth="2.8" />
              <text x="385" y="399" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700">L1</text>

              <circle cx="235" cy="200" r="14" fill="#090B10" stroke={teamA?.accentColor ?? '#B6FF32'} strokeWidth="2.2" strokeDasharray="3 2" />
              <text x="235" y="204" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700">L2</text>

              <circle cx="575" cy="395" r="15" fill="#090B10" stroke={teamB?.accentColor ?? '#00D9FF'} strokeWidth="2.8" />
              <text x="575" y="399" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700">V1</text>

              <circle cx="725" cy="200" r="14" fill="#090B10" stroke={teamB?.accentColor ?? '#00D9FF'} strokeWidth="2.2" strokeDasharray="3 2" />
              <text x="725" y="204" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700">V2</text>
            </g>

            {/* Swinging Racket on Shot */}
            <AnimatePresence>
              {ballState.shooting && (
                <motion.g
                  key={`racket-${ballState.key}`}
                  initial={{ rotate: -38, opacity: 0 }}
                  animate={{ rotate: 22, opacity: [0, 1, 1, 0] }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  style={{ originX: `${startX}px`, originY: `${startY + 12}px` }}
                >
                  <rect
                    x={startX - 4}
                    y={startY + 6}
                    width="8"
                    height="22"
                    rx="3"
                    fill={ballState.target === 'upper' ? '#B6FF32' : '#00D9FF'}
                  />
                  <ellipse cx={startX} cy={startY - 6} rx="14" ry="15" fill="#141923" stroke="#FFFFFF" strokeWidth="2" />
                </motion.g>
              )}
            </AnimatePresence>

            {/* Shot Motion Trail */}
            {ballState.shooting && (
              <motion.path
                key={`trail-${ballState.key}`}
                d={shotPath}
                fill="none"
                stroke={ballState.target === 'upper' ? '#B6FF32' : '#00D9FF'}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="10 8"
                initial={{ pathLength: 0, opacity: 0.9 }}
                animate={{ pathLength: 1, opacity: [0.9, 0.8, 0] }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              />
            )}

            {/* Ping-Pong Ball */}
            <motion.g
              key={`ball-${ballState.key}`}
              filter="url(#ballShadowLong)"
              initial={{ x: 0, y: 0 }}
              animate={
                ballState.shooting
                  ? {
                      x: [0, (targetX - startX) * 0.55, targetX - startX],
                      y: [0, -170, targetY - startY],
                      scale: [1, 1.32, 1],
                    }
                  : { x: 0, y: [0, -4, 0] }
              }
              transition={
                ballState.shooting
                  ? { duration: 0.62, ease: [0.16, 1, 0.3, 1] }
                  : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
              }
            >
              <circle
                cx={ballState.shooting ? startX : 480}
                cy={ballState.shooting ? startY : 291}
                r="7.5"
                fill="#FFFFFF"
                stroke="#090B10"
                strokeWidth="1.5"
              />
            </motion.g>

            {/* Dimension Callouts */}
            <text x="74" y="448" fill="rgba(255,255,255,0.48)" fontSize="10" className="font-mono-num">
              LADO LARGO · 2 PORTERÍAS PARALELAS
            </text>
            <text x="886" y="448" textAnchor="end" fill="rgba(255,255,255,0.48)" fontSize="10" className="font-mono-num">
              CONCRETO EXTERIOR · VISTA SUPERIOR
            </text>
          </svg>

          {/* Animated Goal Celebration Overlay */}
          <AnimatePresence>
            {goalBanner?.visible && (
              <motion.div
                initial={{ opacity: 0, scale: 0.85, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: -12 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none px-4"
              >
                <div
                  className="px-7 py-5 rounded-2xl bg-[#090B10]/92 backdrop-blur-md border-2 text-center shadow-2xl"
                  style={{ borderColor: goalBanner.accent }}
                >
                  <div
                    className="font-display font-extrabold text-4xl sm:text-5xl tracking-tight leading-none"
                    style={{ color: goalBanner.accent }}
                  >
                    ¡GOL EN {goalBanner.zone === 'upper' ? 'PORTERÍA 1' : 'PORTERÍA 2'}!
                  </div>
                  <div className="text-sm sm:text-base font-semibold text-white mt-2">
                    {goalBanner.teamName}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Zone Inspector & Interactive Shot Buttons */}
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 p-4 rounded-xl bg-[#141923] border border-white/10 flex flex-col justify-center">
            {activeInfo && (
              <div className="flex items-start gap-3.5">
                <div
                  className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center"
                  style={{ backgroundColor: `${activeInfo.accent}20`, color: activeInfo.accent }}
                >
                  {selectedZone === 'flowers' ? (
                    <Flower2 className="w-5 h-5" />
                  ) : selectedZone === 'goal_1' || selectedZone === 'goal_2' ? (
                    <Crosshair className="w-5 h-5" />
                  ) : selectedZone === 'center' ? (
                    <Sparkles className="w-5 h-5" />
                  ) : (
                    <Shield className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-white">
                    <span>{activeInfo.title}</span>
                    <span className="text-[#8993A4] font-normal text-xs">· {activeInfo.subtitle}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#8993A4] mt-1 leading-relaxed">
                    {activeInfo.detail}
                  </p>
                </div>
              </div>
            )}
          </div>

          {interactiveDemo && (
            <div className="lg:col-span-5 p-4 rounded-xl bg-[#141923] border border-white/10 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => triggerShot('upper')}
                className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#B6FF32] text-[#090B10] font-semibold text-xs sm:text-sm hover:brightness-105 transition-all cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                Gol Portería 1
              </button>
              <button
                type="button"
                onClick={() => triggerShot('lower')}
                className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#00D9FF] text-[#090B10] font-semibold text-xs sm:text-sm hover:brightness-105 transition-all cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                Gol Portería 2
              </button>
              {!match && (demoScoreA > 0 || demoScoreB > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setDemoScoreA(0);
                    setDemoScoreB(0);
                  }}
                  title="Reiniciar marcador demo"
                  className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#8993A4] hover:text-white border border-white/10 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
