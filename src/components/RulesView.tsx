import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertOctagon,
  AlertTriangle,
  TimerReset,
  Crosshair,
  CornerUpLeft,
  Handshake,
  CircleDot,
  ShieldCheck,
  Play,
  RotateCcw,
  Zap,
} from 'lucide-react';

const RULES = [
  {
    num: '01',
    title: 'Tarjeta Roja · 60 Segundos',
    desc: 'Todo jugador expulsado con tarjeta roja debe abandonar la cancha durante exactamente 60 segundos mientras su compañero defiende en inferioridad numérica.',
    accent: '#FF4757',
    icon: AlertOctagon,
  },
  {
    num: '02',
    title: 'Reducción por Gol (-10s)',
    desc: 'Por cada gol anotado por cualquiera de los dos equipos, se descuentan 10 segundos del tiempo restante de expulsión. El reloj nunca baja de cero.',
    accent: '#B6FF32',
    icon: TimerReset,
  },
  {
    num: '03',
    title: 'Saque Central',
    desc: 'El partido se inicia desde el punto central del rectángulo de concreto con ambos dúos listos y señalización oficial del árbitro.',
    accent: '#00D9FF',
    icon: Crosshair,
  },
  {
    num: '04',
    title: 'Pelota Fuera de Límites',
    desc: 'Cuando la pelota sale del área de juego, el equipo contrario toma la posesión y reanuda desde el punto exacto indicado por el árbitro.',
    accent: '#FFFFFF',
    icon: CornerUpLeft,
  },
  {
    num: '05',
    title: 'Juego Limpio',
    desc: 'Quedan estrictamente prohibidos los empujones, golpes, agarres o cualquier agresión física. El RAQUEBOL se compite con velocidad y técnica.',
    accent: '#36E58C',
    icon: Handshake,
  },
  {
    num: '06',
    title: 'Liga de 6 Jornadas y Penaltis',
    desc: 'La liga se disputa en 6 jornadas oficiales: Victoria 3 pts, Empate 1 pt, Derrota 0 pts. Si se requiere desempate directo, se resuelve con tanda de tres penaltis por equipo.',
    accent: '#FFB800',
    icon: CircleDot,
  },
  {
    num: '07',
    title: 'Tarjeta Amarilla · Prohibido Patear',
    desc: 'No está permitido patear la pelota con los pies durante el juego. Si un jugador golpea o patea la pelota con el pie, será sancionado con tarjeta amarilla.',
    accent: '#FFD43B',
    icon: AlertTriangle,
  },
  {
    num: '08',
    title: 'Atajadas del Portero',
    desc: 'Cuando un jugador se encuentra defendiendo la portería y le disparan, puede tapar o bloquear la pelota utilizando cualquier parte del cuerpo.',
    accent: '#00D9FF',
    icon: ShieldCheck,
  },
];

export const RulesView: React.FC = () => {
  // Interactive live rule simulator for Red Card 60s -> -10s per goal
  const [simRunning, setSimRunning] = useState(false);
  const [simRemaining, setSimRemaining] = useState(60);
  const [simGoals, setSimGoals] = useState(0);

  useEffect(() => {
    if (!simRunning) return;
    if (simRemaining <= 0) {
      setSimRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setSimRemaining((r) => Math.max(0, r - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [simRunning, simRemaining]);

  const handleSimGoal = () => {
    if (!simRunning && simRemaining === 0) return;
    setSimGoals((g) => g + 1);
    setSimRemaining((r) => Math.max(0, r - 10));
  };

  const handleSimReset = () => {
    setSimRunning(false);
    setSimRemaining(60);
    setSimGoals(0);
  };

  const eligible = simRemaining === 0;

  return (
    <div className="space-y-10">
      <div>
        <p className="text-xs font-medium text-[#B6FF32] tracking-wide">Normativa oficial RAQUEBOL</p>
        <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-white tracking-tight mt-1">
          REGLAMENTO OFICIAL
        </h2>
        <p className="text-sm text-[#8993A4] mt-2 max-w-2xl">
          Reglas claras diseñadas para mantener partidos intensos, dinámicos y justos sobre concreto.
        </p>
      </div>

      {/* Interactive 60s Red Card / -10s Goal Deduction Simulator */}
      <div className="rounded-2xl bg-[#141923] border border-white/10 p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-2">
            <div className="text-xs font-semibold text-[#FF4757]">
              Simulador interactivo de regla única
            </div>
            <h3 className="font-display font-bold text-3xl text-white">
              Prueba la Reducción de Expulsión por Gol
            </h3>
            <p className="text-sm text-[#8993A4] leading-relaxed">
              Inicia la tarjeta roja de 60 segundos y registra un gol de cualquiera de los dos equipos para ver cómo se descuentan 10 segundos al instante.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-3">
              <button
                type="button"
                onClick={() => {
                  if (simRemaining === 0) setSimRemaining(60);
                  setSimRunning((r) => !r);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF4757] text-white font-semibold text-sm hover:brightness-110 transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                {simRunning ? 'Pausar cronómetro' : 'Sacar Tarjeta Roja (60s)'}
              </button>
              <button
                type="button"
                onClick={handleSimGoal}
                disabled={simRemaining === 0}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#B6FF32] text-[#090B10] font-semibold text-sm hover:brightness-105 transition-all cursor-pointer disabled:opacity-40"
              >
                <Zap className="w-4 h-4" />
                Simular Gol (-10s)
              </button>
              <button
                type="button"
                onClick={handleSimReset}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/5 text-[#8993A4] hover:text-white border border-white/10 text-sm transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reiniciar
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div
              className={`rounded-2xl p-6 border text-center transition-colors ${
                eligible
                  ? 'bg-[#36E58C]/10 border-[#36E58C]/40'
                  : 'bg-[#090B10] border-white/10'
              }`}
            >
              <div className="text-xs font-medium text-[#8993A4]">
                {eligible
                  ? 'El jugador ya puede regresar a la cancha'
                  : simRunning
                    ? 'Expulsión activa · Tiempo restante'
                    : 'Listo para simular expulsión'}
              </div>
              <div
                className={`font-mono-num font-bold text-6xl sm:text-7xl mt-2 leading-none ${
                  eligible ? 'text-[#36E58C]' : simRunning ? 'text-[#FF4757]' : 'text-white'
                }`}
              >
                {String(simRemaining).padStart(2, '0')}s
              </div>
              <div className="mt-4 h-2 w-full rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full"
                  animate={{ width: `${(simRemaining / 60) * 100}%` }}
                  transition={{ duration: 0.25 }}
                  style={{ backgroundColor: eligible ? '#36E58C' : '#FF4757' }}
                />
              </div>
              <div className="text-xs text-[#8993A4] mt-3 font-mono-num">
                Goles descontados: {simGoals} (-{simGoals * 10}s)
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {RULES.map((r, i) => {
          const Icon = r.icon;
          return (
            <motion.div
              key={r.num}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: i * 0.05 }}
              whileHover={{ y: -3 }}
              className="rounded-2xl bg-[#141923] border border-white/10 p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `${r.accent}1A`, color: r.accent }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono-num text-xs text-[#8993A4]">{r.num}</span>
                </div>
                <h3 className="font-display font-bold text-2xl text-white">{r.title}</h3>
                <p className="text-sm text-[#8993A4] mt-2.5 leading-relaxed">{r.desc}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
