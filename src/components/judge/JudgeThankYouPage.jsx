import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Trophy, CheckCircle2, Lock } from 'lucide-react';
import BrandLogos from '../BrandLogos';
import LotEmblem from '../emblems/LotEmblem';
import { resolveTeamLot } from '../../data/lotIdentities';

const PARTICLES = [
  { left: '10%', top: '16%', size: 6, delay: 0.1 },
  { left: '24%', top: '10%', size: 8, delay: 0.35 },
  { left: '46%', top: '12%', size: 5, delay: 0.7 },
  { left: '72%', top: '11%', size: 7, delay: 0.25 },
  { left: '88%', top: '20%', size: 6, delay: 0.55 },
  { left: '16%', top: '78%', size: 5, delay: 0.45 },
  { left: '82%', top: '74%', size: 7, delay: 0.85 },
];

export default function JudgeThankYouPage({ finalWinners }) {
  const prefersReduced = useReducedMotion();

  const podium = [
    {
      label: 'First Prize · 1st Place',
      data: finalWinners?.firstPlace,
      cardClass:
        'border-amber-400/40 bg-gradient-to-b from-amber-500/12 to-[#0B0E14]',
      badgeClass: 'text-amber-300 bg-amber-400/15 border-amber-400/30',
    },
    {
      label: 'Second Prize · 2nd Place',
      data: finalWinners?.secondPlace,
      cardClass:
        'border-zinc-400/30 bg-gradient-to-b from-zinc-400/10 to-[#0B0E14]',
      badgeClass: 'text-zinc-200 bg-white/[0.08] border-white/15',
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: prefersReduced ? 0 : 0.1,
        delayChildren: 0.05,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: prefersReduced ? 0 : 14 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
    },
  };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-[#0B0E14] border border-white/[0.08] p-6 sm:p-11 shadow-2xl text-center">
      {/* Soft ambient orange/gold glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[460px] h-[280px] rounded-full opacity-60 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(251,191,36,0.2) 0%, rgba(249,115,22,0.12) 55%, transparent 78%)',
        }}
      />

      {/* Subtle floating celebratory particles */}
      {!prefersReduced &&
        PARTICLES.map((p, idx) => (
          <motion.span
            key={idx}
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full bg-gradient-to-br from-amber-300 to-orange-400"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
            }}
            animate={{ y: [-6, 8, -6], opacity: [0.2, 0.65, 0.2] }}
            transition={{
              duration: 4.4 + idx * 0.35,
              repeat: Infinity,
              delay: p.delay,
              ease: 'easeInOut',
            }}
          />
        ))}

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="relative z-10 max-w-xl mx-auto space-y-6"
      >
        <motion.div variants={itemVariants} className="flex justify-center">
          <BrandLogos variant="dark" size="sm" />
        </motion.div>

        <motion.div variants={itemVariants} className="flex justify-center">
          <motion.div
            animate={prefersReduced ? {} : { y: [-3, 3, -3] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-400 via-orange-400 to-amber-500 text-[#050608] flex items-center justify-center shadow-[0_16px_40px_rgba(245,158,11,0.3)]"
          >
            <Trophy className="w-10 h-10" />
          </motion.div>
        </motion.div>

        <motion.div variants={itemVariants}>
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#35C98B]/15 border border-[#35C98B]/30 text-xs font-bold text-[#35C98B]">
            <CheckCircle2 className="w-4 h-4" />
            Scoring &amp; Winner Selection Submitted
          </span>
        </motion.div>

        <motion.div variants={itemVariants} className="space-y-2.5">
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#F8F9FA]">
            Thank You for Being Part of Python Clash
          </h1>
          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
            All team evaluations and official First and Second Place winner
            selections have been recorded and locked in Firestore.
          </p>
        </motion.div>

        {/* Official First & Second Place Winners */}
        <motion.div
          variants={itemVariants}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-left"
        >
          {podium.map((slot) => (
            <div
              key={slot.label}
              className={`rounded-xl border p-4 space-y-3 ${slot.cardClass}`}
            >
              <span
                className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${slot.badgeClass}`}
              >
                {slot.label}
              </span>
              <div className="flex items-center gap-3">
                <LotEmblem
                  lot={resolveTeamLot(slot.data)}
                  size={36}
                  className="shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-base font-extrabold text-[#F8F9FA] truncate">
                    {slot.data?.teamName || '—'}
                  </div>
                  {typeof slot.data?.score === 'number' && (
                    <div className="text-xs font-mono text-orange-300">
                      Final Score: {slot.data.score} / 100
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="pt-2 flex items-center justify-center gap-2 text-xs text-zinc-500"
        >
          <Lock className="w-3.5 h-3.5 text-zinc-400" />
          <span>
            Finalized results are read-only and synced to the Admin Dashboard.
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
}
