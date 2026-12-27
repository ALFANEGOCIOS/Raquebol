import React from 'react';
import { motion } from 'framer-motion';

interface RaquebolLogoProps {
  size?: number;
  showWordmark?: boolean;
  animated?: boolean;
  className?: string;
}

export const RaquebolLogo: React.FC<RaquebolLogoProps> = ({
  size = 34,
  showWordmark = false,
  animated = false,
  className = '',
}) => {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        initial={animated ? { rotate: -12, scale: 0.9 } : undefined}
        animate={animated ? { rotate: 0, scale: 1 } : undefined}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        whileHover={{ scale: 1.06, rotate: 4 }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="rqLogoLime" x1="6" y1="8" x2="58" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#B6FF32" />
            <stop offset="100%" stopColor="#00D9FF" />
          </linearGradient>
          <linearGradient id="rqLogoPaddle" x1="12" y1="14" x2="46" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0D121B" />
          </linearGradient>
        </defs>

        {/* Hexagonal dynamic sports frame */}
        <path
          d="M32 3L57 17.5V46.5L32 61L7 46.5V17.5L32 3Z"
          fill="#0F141E"
          stroke="url(#rqLogoLime)"
          strokeWidth="2.5"
        />

        {/* Speed arcs */}
        <path
          d="M15 24C21 15 35 12 45 18"
          stroke="#00D9FF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
        <path
          d="M49 40C43 49 29 52 19 46"
          stroke="#B6FF32"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />

        {/* Stylized ping-pong racket angled dynamically */}
        <g transform="rotate(-38 30 33)">
          <rect x="27.2" y="38" width="5.6" height="14" rx="2" fill="#B6FF32" />
          <ellipse
            cx="30"
            cy="27"
            rx="11.5"
            ry="13"
            fill="url(#rqLogoPaddle)"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
          <line x1="20.5" y1="29.5" x2="39.5" y2="29.5" stroke="#B6FF32" strokeWidth="1.4" strokeOpacity="0.85" />
        </g>

        {/* Dynamic ping-pong ball with motion trail */}
        <path
          d="M27 25L45 17"
          stroke="#B6FF32"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="2 3"
          strokeOpacity="0.85"
        />
        <motion.circle
          cx="46"
          cy="17"
          r="5.5"
          fill="#FFFFFF"
          stroke="#090B10"
          strokeWidth="1.5"
          animate={
            animated
              ? {
                  scale: [1, 1.15, 1],
                }
              : undefined
          }
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        />
        <circle cx="44.3" cy="15.3" r="1.4" fill="#B6FF32" fillOpacity="0.8" />
      </motion.svg>

      {showWordmark && (
        <span className="font-display font-extrabold tracking-tight text-xl leading-none text-white">
          RAQUE<span className="text-[#B6FF32]">BOL</span>
        </span>
      )}
    </span>
  );
};
