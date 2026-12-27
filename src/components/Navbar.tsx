import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { RaquebolLogo } from './RaquebolLogo.tsx';

export type NavTab =
  | 'inicio'
  | 'partidos'
  | 'llaves'
  | 'equipos'
  | 'estadisticas'
  | 'reglamento'
  | 'admin';

interface NavbarProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  isAdminSignedIn: boolean;
}

const NAV_LINKS: Array<{ id: NavTab; label: string }> = [
  { id: 'partidos', label: 'Partidos' },
  { id: 'llaves', label: 'Liga' },
  { id: 'equipos', label: 'Equipos' },
  { id: 'estadisticas', label: 'Estadísticas' },
  { id: 'reglamento', label: 'Reglamento' },
];

export const Navbar: React.FC<NavbarProps> = ({ activeTab, onNavigate, isAdminSignedIn }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleGo = (tab: NavTab) => {
    onNavigate(tab);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#090B10]/88 backdrop-blur-xl border-b border-white/[0.08]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleGo('inicio')}
          className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B6FF32] rounded-lg"
          aria-label="Ir al inicio de RAQUEBOL LEAGUE"
        >
          <RaquebolLogo size={32} showWordmark />
        </button>

        {/* Zone 2: 5 clean single-line text links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Navegación principal">
          {NAV_LINKS.map((link) => {
            const active = activeTab === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleGo(link.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-[#8993A4] hover:text-white'
                }`}
              >
                {link.label}
                {active && (
                  <motion.span
                    layoutId="rq-nav-underline"
                    className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#B6FF32]"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleGo('admin')}
            className={`hidden md:inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-semibold tracking-wide whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              activeTab === 'admin'
                ? 'bg-[#B6FF32] text-[#090B10]'
                : 'bg-white/10 text-white hover:bg-[#B6FF32] hover:text-[#090B10]'
            }`}
          >
            {isAdminSignedIn ? 'Panel Admin' : 'Administrar'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="md:hidden p-2 rounded-lg text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="md:hidden border-t border-white/10 bg-[#0E131D] px-4 py-4 space-y-1"
            aria-label="Menú móvil"
          >
            <button
              type="button"
              onClick={() => handleGo('inicio')}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                activeTab === 'inicio' ? 'bg-[#B6FF32]/15 text-[#B6FF32]' : 'text-white hover:bg-white/5'
              }`}
            >
              Inicio
            </button>
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => handleGo(link.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                  activeTab === link.id ? 'bg-[#B6FF32]/15 text-[#B6FF32]' : 'text-white hover:bg-white/5'
                }`}
              >
                {link.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleGo('admin')}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold bg-[#B6FF32] text-[#090B10] mt-2"
            >
              {isAdminSignedIn ? 'Panel Admin' : 'Administrar'}
            </button>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};
