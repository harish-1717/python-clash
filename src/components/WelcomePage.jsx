import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ArrowRight, LogOut, Maximize2 } from 'lucide-react';
import BrandLogos from './BrandLogos';
import OrangeArenaBackdrop from './OrangeArenaBackdrop';
import LotEmblem from './emblems/LotEmblem';
import { resolveTeamLot } from '../data/lotIdentities';

const SPECS = [
  { value: '05', label: 'Challenges' },
  { value: '01:00:30', label: 'Duration' },
  { value: '125', label: 'Test Cases' },
  { value: 'Pyodide', label: 'Python 3 Engine' },
];

export default function WelcomePage({ team, onStart, onLogout }) {
  const [launching, setLaunching] = useState(false);
  const prefersReduced = useReducedMotion();
  const teamLot = resolveTeamLot(team);

  const handleStart = () => {
    if (launching) return;
    setLaunching(true);
    try {
      const el = document.documentElement;
      if (el.requestFullscreen && !document.fullscreenElement) {
        Promise.resolve(el.requestFullscreen()).catch(() => {});
      }
    } catch {
      // Fullscreen denied or unsupported; continue without blocking
    }
    setTimeout(() => {
      onStart();
    }, 320);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: prefersReduced ? 0 : 0.09, delayChildren: 0.06 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: prefersReduced ? 0 : 18 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
    },
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#050608] text-[#F8F9FA] flex flex-col">
      <OrangeArenaBackdrop />

      {/* Top minimal bar */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative z-20 flex items-center justify-between px-6 sm:px-10 py-5 border-b border-white/[0.06]"
      >
        <BrandLogos variant="dark" size="sm" />
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-[#8B95A5] hover:text-[#F8F9FA] hover:bg-white/[0.04] border border-white/[0.08] transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </motion.header>

      {/* Main full-bleed dark arena stage */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-8 sm:py-12">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="w-full max-w-4xl flex flex-col items-center text-center"
        >
          {/* GRAND Team Emblem with orbital spotlight */}
          <motion.div
            variants={itemVariants}
            className="relative flex items-center justify-center mb-6"
          >
            {/* Radial orange-amber halo */}
            <div
              className="absolute w-64 h-64 rounded-full pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,140,66,0.22) 0%, rgba(255,183,3,0.08) 45%, transparent 72%)',
              }}
            />

            {/* Outer rotating dashed ring */}
            {!prefersReduced && (
              <motion.svg
                viewBox="0 0 220 220"
                className="absolute w-52 h-52 sm:w-56 sm:h-56 pointer-events-none"
                animate={{ rotate: 360 }}
                transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
              >
                <circle
                  cx="110"
                  cy="110"
                  r="102"
                  fill="none"
                  stroke="url(#welcomeRingGrad)"
                  strokeWidth="1"
                  strokeDasharray="6 8"
                  opacity="0.55"
                />
                <defs>
                  <linearGradient id="welcomeRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FB923C" />
                    <stop offset="50%" stopColor="#FFB703" />
                    <stop offset="100%" stopColor="#F97316" />
                  </linearGradient>
                </defs>
              </motion.svg>
            )}

            {/* Floating grand emblem */}
            <motion.div
              animate={prefersReduced ? {} : { y: [-4, 4, -4] }}
              transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
              className="relative z-10 drop-shadow-[0_18px_45px_rgba(255,140,66,0.28)]"
            >
              <LotEmblem lot={teamLot} size={152} animated={!prefersReduced} />
            </motion.div>
          </motion.div>

          {/* GRAND Team Name */}
          <motion.div variants={itemVariants} className="mb-5">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-orange-300/80 mb-2">
              <span className="w-6 h-px bg-gradient-to-r from-transparent to-orange-400/70" />
              Competing Team
              <span className="w-6 h-px bg-gradient-to-l from-transparent to-orange-400/70" />
            </div>
            <h2 className="text-4xl sm:text-6xl font-black tracking-tight text-[#F8F9FA] leading-none">
              {team?.teamName || 'TEAM'}
            </h2>
            {(team?.college || team?.programme) && (
              <p className="mt-2.5 text-xs sm:text-sm text-[#7E8898] tracking-wide">
                {[team?.college, team?.programme].filter(Boolean).join('  •  ')}
              </p>
            )}
          </motion.div>

          {/* Competition Title + Subtitle */}
          <motion.div variants={itemVariants} className="max-w-2xl mb-8">
            <h1 className="text-lg sm:text-xl font-extrabold uppercase tracking-[0.26em] bg-gradient-to-r from-orange-300 via-amber-300 to-orange-500 bg-clip-text text-transparent">
              PYTHON CLASH
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-[#9AA4B2] leading-relaxed">
              Solve five algorithmic Python challenges in any order. Run sample cases freely, and
              submit for full 25-case evaluation before the 1-hour clock expires.
            </p>
          </motion.div>

          {/* Clean architectural spec strip (no 2x2 generic icon cards) */}
          <motion.div
            variants={itemVariants}
            className="w-full max-w-2xl grid grid-cols-2 sm:grid-cols-4 border-y border-white/[0.08] bg-white/[0.015] backdrop-blur-sm mb-9"
          >
            {SPECS.map((spec, idx) => (
              <div
                key={spec.label}
                className={`py-4 px-3 flex flex-col items-center justify-center ${
                  idx % 2 === 1 ? 'border-l border-white/[0.06]' : ''
                } ${idx >= 2 ? 'border-t sm:border-t-0 border-white/[0.06]' : ''} ${
                  idx > 0 ? 'sm:border-l sm:border-white/[0.06]' : ''
                }`}
              >
                <span className="text-xl sm:text-2xl font-black tracking-tight bg-gradient-to-r from-[#F8F9FA] to-[#CBD5E1] bg-clip-text text-transparent font-mono">
                  {spec.value}
                </span>
                <span className="mt-1 text-[10px] uppercase tracking-[0.2em] text-[#7E8898] font-medium">
                  {spec.label}
                </span>
              </div>
            ))}
          </motion.div>

          {/* Primary CTA */}
          <motion.div variants={itemVariants} className="flex flex-col items-center gap-3">
            <motion.button
              type="button"
              onClick={handleStart}
              disabled={launching}
              whileHover={prefersReduced ? {} : { scale: 1.025 }}
              whileTap={prefersReduced ? {} : { scale: 0.98 }}
              className="group relative inline-flex items-center justify-center gap-3 px-9 py-4 rounded-xl bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500 text-[#050608] font-extrabold text-sm sm:text-base tracking-wide shadow-[0_12px_40px_rgba(255,140,66,0.32)] hover:shadow-[0_16px_50px_rgba(255,160,66,0.45)] transition-shadow cursor-pointer disabled:opacity-70 overflow-hidden"
            >
              <span className="relative z-10 flex items-center gap-2.5">
                {launching ? 'Entering Arena...' : 'Start Competition'}
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </span>
            </motion.button>

            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#6E7785]">
              <Maximize2 className="w-3 h-3 text-orange-400/70" />
              Enters fullscreen arena automatically
            </span>
          </motion.div>
        </motion.div>
      </main>

      {/* Launch transition curtain */}
      <AnimatePresence>
        {launching && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="fixed inset-0 z-50 bg-[#050608]/95 backdrop-blur-md flex flex-col items-center justify-center gap-3"
          >
            <div className="w-10 h-10 rounded-full border-2 border-orange-400/30 border-t-orange-400 animate-spin" />
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-orange-300">
              Launching Python Clash
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
