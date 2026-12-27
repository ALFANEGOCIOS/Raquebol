import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring } from 'framer-motion';
import { RaquebolLogo } from './RaquebolLogo.tsx';

// =====================================
// CINEMATIC HERO INTRO SEQUENCE
// =====================================
interface HeroIntroProps {
  onComplete: () => void;
}

export const HeroIntroSequence: React.FC<HeroIntroProps> = ({ onComplete }) => {
  const [stage, setStage] = useState<0 | 1 | 2 | 3>(0);

  useEffect(() => {
    const t1 = window.setTimeout(() => setStage(1), 520); // Racket swings & impacts ball
    const t2 = window.setTimeout(() => setStage(2), 1150); // Ball shoots across & reveals logo
    const t3 = window.setTimeout(() => setStage(3), 2350); // Fade out to homepage
    const t4 = window.setTimeout(() => onComplete(), 2750);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [onComplete]);

  return (
    <AnimatePresence>
      <motion.div
        key="hero-intro"
        initial={{ opacity: 1 }}
        animate={{ opacity: stage === 3 ? 0 : 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="fixed inset-0 z-50 bg-[#090B10] flex items-center justify-center overflow-hidden"
      >
        {/* Subtle concrete grid glow */}
        <div className="absolute inset-0 rq-grid-bg opacity-60" />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(182,255,50,0.09) 0%, rgba(0,217,255,0.04) 38%, rgba(9,11,16,1) 74%)',
          }}
        />

        {/* Animated Ping-Pong Ball Entering */}
        <motion.div
          className="absolute"
          initial={{ x: '-45vw', y: '-14vh', scale: 0.7, opacity: 0 }}
          animate={
            stage === 0
              ? { x: '-8vw', y: '2vh', scale: 1.05, opacity: 1 }
              : stage === 1
                ? { x: '36vw', y: '-10vh', scale: 0.85, opacity: 1 }
                : { x: '58vw', y: '-24vh', scale: 0.45, opacity: 0 }
          }
          transition={{
            duration: stage === 0 ? 0.52 : 0.62,
            ease: stage === 0 ? [0.22, 1, 0.36, 1] : [0.16, 1, 0.3, 1],
          }}
        >
          <div className="relative">
            {/* Motion trail */}
            <motion.div
              className="absolute top-1/2 right-1/2 -translate-y-1/2 h-3 rounded-full pointer-events-none"
              style={{
                width: stage >= 1 ? 210 : 90,
                background:
                  stage >= 1
                    ? 'linear-gradient(90deg, transparent 0%, rgba(0,217,255,0.35) 55%, rgba(182,255,50,0.95) 100%)'
                    : 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 100%)',
                transformOrigin: 'right center',
                transform: stage >= 1 ? 'rotate(-14deg)' : 'rotate(16deg)',
              }}
            />
            <div className="w-7 h-7 rounded-full bg-white shadow-[0_0_28px_rgba(182,255,50,0.9)] border border-[#090B10]/30" />
          </div>
        </motion.div>

        {/* Stylized Racket Swing */}
        <motion.div
          className="absolute pointer-events-none"
          initial={{ x: '-30vw', y: '28vh', rotate: -70, opacity: 0 }}
          animate={
            stage === 0
              ? { x: '-16vw', y: '10vh', rotate: -48, opacity: 0.9 }
              : stage === 1
                ? { x: '-5vw', y: '0vh', rotate: 18, opacity: 1 }
                : { x: '-22vw', y: '34vh', rotate: -35, opacity: 0 }
          }
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        >
          <svg width="160" height="190" viewBox="0 0 120 150" fill="none">
            <rect x="52" y="92" width="16" height="48" rx="5" fill="#B6FF32" />
            <rect x="55" y="96" width="10" height="40" rx="3" fill="#090B10" fillOpacity="0.35" />
            <ellipse
              cx="60"
              cy="54"
              rx="42"
              ry="46"
              fill="#141923"
              stroke="#B6FF32"
              strokeWidth="4"
            />
            <ellipse cx="60" cy="54" rx="35" ry="39" fill="#0D1118" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="1.5" />
            <line x1="25" y1="68" x2="95" y2="68" stroke="#00D9FF" strokeWidth="2.5" strokeOpacity="0.8" />
          </svg>
        </motion.div>

        {/* Impact Shockwave Ring */}
        {stage >= 1 && (
          <motion.div
            initial={{ scale: 0.2, opacity: 0.95 }}
            animate={{ scale: 4.2, opacity: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-24 h-24 rounded-full border-2 border-[#B6FF32] pointer-events-none"
            style={{ left: 'calc(50% - 7vw)', top: 'calc(50% - 2vh)' }}
          />
        )}

        {/* RAQUEBOL Identity Reveal */}
        <motion.div
          className="relative z-10 flex flex-col items-center text-center px-6"
          initial={{ opacity: 0, scale: 0.88, y: 18 }}
          animate={
            stage >= 2
              ? { opacity: 1, scale: 1, y: 0 }
              : { opacity: 0, scale: 0.88, y: 18 }
          }
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        >
          <RaquebolLogo size={78} animated />
          <h1 className="font-display font-extrabold text-6xl sm:text-7xl tracking-tight text-white mt-4 leading-none">
            RAQUE<span className="text-[#B6FF32]">BOL</span>{' '}
            <span className="text-[#00D9FF]">LEAGUE</span>
          </h1>
          <p className="text-sm sm:text-base text-[#8993A4] tracking-[0.22em] uppercase mt-3">
            Concreto · Raqueta · Velocidad
          </p>
        </motion.div>

        {/* Skip Intro Button */}
        <button
          type="button"
          onClick={onComplete}
          className="absolute bottom-8 right-8 text-xs font-medium text-[#8993A4] hover:text-white border border-white/15 px-4 py-2 rounded-lg transition-colors cursor-pointer"
        >
          Saltar intro
        </button>
      </motion.div>
    </AnimatePresence>
  );
};

// =====================================
// CURSOR-REACTIVE FLOATING BALLS
// =====================================
export const FloatingAmbientBalls: React.FC = () => {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 70, damping: 18 });
  const sy = useSpring(my, { stiffness: 70, damping: 18 });
  const sx2 = useSpring(mx, { stiffness: 45, damping: 22 });
  const sy2 = useSpring(my, { stiffness: 45, damping: 22 });

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 34;
      const ny = (e.clientY / window.innerHeight - 0.5) * 26;
      mx.set(nx);
      my.set(ny);
    };
    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, [mx, my]);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      <motion.div
        style={{ x: sx, y: sy }}
        className="absolute top-[16%] left-[7%] w-5 h-5 rounded-full bg-white/80 shadow-[0_0_24px_rgba(182,255,50,0.45)] opacity-35"
      />
      <motion.div
        style={{ x: sx2, y: sy2 }}
        className="absolute top-[62%] right-[6%] w-4 h-4 rounded-full bg-[#B6FF32]/80 shadow-[0_0_24px_rgba(182,255,50,0.5)] opacity-25"
      />
      <motion.div
        style={{ x: sx, y: sy2 }}
        className="absolute bottom-[18%] left-[18%] w-3 h-3 rounded-full bg-[#00D9FF]/80 shadow-[0_0_18px_rgba(0,217,255,0.45)] opacity-25"
      />
      {/* Subtle orbital curved SVG arc */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.07]" viewBox="0 0 1440 900" fill="none" preserveAspectRatio="none">
        <path
          d="M-40 620 Q 420 260, 880 510 T 1500 180"
          stroke="#B6FF32"
          strokeWidth="1.5"
          strokeDasharray="6 10"
        />
        <path
          d="M-40 240 Q 520 520, 1020 200 T 1500 620"
          stroke="#00D9FF"
          strokeWidth="1.2"
          strokeDasharray="4 12"
        />
      </svg>
    </div>
  );
};

// =====================================
// ANIMATED NUMERIC COUNTER
// =====================================
export const AnimatedCounter: React.FC<{
  value: number;
  suffix?: string;
  prefix?: string;
  className?: string;
}> = ({ value, suffix = '', prefix = '', className = '' }) => {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let frame = 0;
    const start = display;
    const delta = value - start;
    if (delta === 0) return;
    const duration = 550;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + delta * eased));
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span className={`font-mono-num ${className}`}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
};

// =====================================
// INTERACTIVE RACKET COMPONENT
// =====================================
export const InteractiveRacket: React.FC<{
  accent?: string;
  size?: number;
  className?: string;
}> = ({ accent = '#B6FF32', size = 84, className = '' }) => {
  const [hitCount, setHitCount] = useState(0);

  return (
    <motion.button
      type="button"
      onClick={() => setHitCount((c) => c + 1)}
      whileHover={{ rotate: 16, scale: 1.08 }}
      whileTap={{ rotate: -26, scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 420, damping: 18 }}
      title="Haz clic para golpear"
      className={`relative inline-flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B6FF32] rounded-xl ${className}`}
    >
      <svg width={size} height={size} viewBox="0 0 96 96" fill="none">
        <g transform="rotate(-32 48 48)">
          <rect x="42.5" y="59" width="11" height="28" rx="4" fill={accent} />
          <ellipse cx="48" cy="37" rx="25" ry="27" fill="#141923" stroke={accent} strokeWidth="3" />
          <ellipse cx="48" cy="37" rx="20" ry="22" fill="#0B0F17" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1.2" />
          <line x1="27" y1="45" x2="69" y2="45" stroke={accent} strokeWidth="2" strokeOpacity="0.7" />
        </g>
      </svg>
      <AnimatePresence>
        {hitCount > 0 && (
          <motion.span
            key={hitCount}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: 48, y: -32, opacity: 0, scale: 0.5 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_16px_rgba(182,255,50,0.9)] pointer-events-none"
          />
        )}
      </AnimatePresence>
    </motion.button>
  );
};

// =====================================
// PLAYER AVATAR WITH ZERO BROKEN IMAGES
// =====================================
export const PlayerAvatar: React.FC<{
  name: string;
  photoUrl?: string;
  accentColor?: string;
  jerseyNumber?: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}> = ({ name, photoUrl, accentColor = '#B6FF32', jerseyNumber, size = 'md', className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const dims = {
    sm: 'w-9 h-9 text-xs rounded-lg',
    md: 'w-12 h-12 text-sm rounded-xl',
    lg: 'w-20 h-20 text-xl rounded-2xl',
    xl: 'w-28 h-28 text-3xl rounded-2xl',
  }[size];

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('');

  if (photoUrl && !imgFailed) {
    return (
      <div
        className={`relative overflow-hidden shrink-0 bg-[#141923] border border-white/10 ${dims} ${className}`}
        style={{ boxShadow: `0 0 0 1px ${accentColor}30` }}
      >
        <img
          src={photoUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center shrink-0 font-display font-bold tracking-tight overflow-hidden border border-white/10 ${dims} ${className}`}
      style={{
        background: `linear-gradient(145deg, ${accentColor}26 0%, #141923 68%, #090B10 100%)`,
        color: '#FFFFFF',
      }}
      aria-label={name}
    >
      <span className="relative z-10">{initials || 'RQ'}</span>
      {jerseyNumber !== undefined && size !== 'sm' && (
        <span
          className="absolute bottom-0.5 right-1.5 font-mono-num text-[10px] font-bold opacity-70"
          style={{ color: accentColor }}
        >
          {jerseyNumber}
        </span>
      )}
    </div>
  );
};

// =====================================
// TEAM LOGO / CREST WITH ZERO BROKEN IMAGES
// =====================================
export const TeamLogo: React.FC<{
  name: string;
  logoUrl?: string;
  accentColor?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}> = ({ name, logoUrl, accentColor = '#B6FF32', size = 'sm', className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logoUrl]);

  const dims = {
    xs: 'w-7 h-7 text-[10px] rounded-md p-0.5',
    sm: 'w-9 h-9 text-xs rounded-lg p-1',
    md: 'w-12 h-12 text-sm rounded-xl p-1',
    lg: 'w-16 h-16 text-lg rounded-xl p-1.5',
    xl: 'w-24 h-24 text-2xl rounded-2xl p-2',
  }[size];

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  if (logoUrl && !imgFailed) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden bg-[#0E131D] border border-white/15 flex items-center justify-center ${dims} ${className}`}
        style={{ boxShadow: `0 0 0 1px ${accentColor}30` }}
      >
        <img
          src={logoUrl}
          alt={`Escudo de ${name}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative shrink-0 flex items-center justify-center font-display font-extrabold tracking-tight border ${dims} ${className}`}
      style={{
        background: `linear-gradient(150deg, ${accentColor}30 0%, #141923 68%, #090B10 100%)`,
        borderColor: `${accentColor}45`,
        color: '#FFFFFF',
      }}
      aria-label={`Escudo de ${name}`}
    >
      <span>{initials || 'RQ'}</span>
    </div>
  );
};

// =====================================
// LIVE COUNTDOWN CLOCK
// =====================================
export const CountdownClock: React.FC<{ targetIso: string }> = ({ targetIso }) => {
  const [diffMs, setDiffMs] = useState(() => Math.max(0, new Date(targetIso).getTime() - Date.now()));

  useEffect(() => {
    const id = window.setInterval(() => {
      setDiffMs(Math.max(0, new Date(targetIso).getTime() - Date.now()));
    }, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  const units = [
    { label: 'Días', val: days },
    { label: 'Hrs', val: hours },
    { label: 'Min', val: minutes },
    { label: 'Seg', val: seconds },
  ];

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      {units.map((u) => (
        <div
          key={u.label}
          className="flex flex-col items-center justify-center min-w-[50px] sm:min-w-[58px] py-2 px-2 rounded-lg bg-[#0E131D] border border-white/10"
        >
          <span className="font-mono-num font-bold text-lg sm:text-xl text-[#B6FF32] leading-none">
            {String(u.val).padStart(2, '0')}
          </span>
          <span className="text-[10px] text-[#8993A4] mt-1">{u.label}</span>
        </div>
      ))}
    </div>
  );
};

// =====================================
// LIVE RED CARD SUSPENSION TIMER
// =====================================
export const SuspensionCountdown: React.FC<{
  startedAt: string;
  initialSeconds: number;
  deductedSeconds: number;
  isActive: boolean;
  playerName: string;
  reason?: string;
  compact?: boolean;
}> = ({ startedAt, initialSeconds, deductedSeconds, isActive, playerName, reason, compact = false }) => {
  const [remaining, setRemaining] = useState(() => {
    if (!isActive) return 0;
    const elapsed = Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
    return Math.max(0, initialSeconds - deductedSeconds - elapsed);
  });

  useEffect(() => {
    const tick = () => {
      if (!isActive) {
        setRemaining(0);
        return;
      }
      const elapsed = Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
      setRemaining(Math.max(0, initialSeconds - deductedSeconds - elapsed));
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [startedAt, initialSeconds, deductedSeconds, isActive]);

  const eligible = remaining === 0;
  const pct = Math.max(0, Math.min(100, (remaining / Math.max(1, initialSeconds)) * 100));

  return (
    <div
      className={`rounded-xl border transition-colors ${
        eligible
          ? 'bg-[#36E58C]/10 border-[#36E58C]/35'
          : 'bg-[#FF4757]/10 border-[#FF4757]/40'
      } ${compact ? 'p-3' : 'p-4'}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-semibold tracking-wide text-white truncate">
            {eligible ? `Habilitado para volver · ${playerName}` : `Expulsado · ${playerName}`}
          </div>
          {!compact && (
            <div className="text-xs text-[#8993A4] mt-0.5 truncate">
              {reason || 'Tarjeta roja oficial'} · Reducción por goles: -{deductedSeconds}s
            </div>
          )}
        </div>
        <div
          className={`font-mono-num font-bold text-2xl shrink-0 ${
            eligible ? 'text-[#36E58C]' : 'text-[#FF4757]'
          }`}
        >
          {eligible ? '00s' : `${String(remaining).padStart(2, '0')}s`}
        </div>
      </div>
      <div className="mt-2.5 h-1.5 w-full rounded-full bg-black/40 overflow-hidden">
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${eligible ? 100 : pct}%`,
            backgroundColor: eligible ? '#36E58C' : '#FF4757',
          }}
        />
      </div>
    </div>
  );
};
