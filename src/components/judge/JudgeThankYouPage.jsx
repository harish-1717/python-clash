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
      cardClass: 'border-amber-300 bg-amber-50/60',
      badgeClass: 'text-amber-800 bg-amber-100 border-amber-300',
    },
    {
      label: 'Second Prize · 2nd Place',
      data: finalWinners?.secondPlace,
      cardClass: 'border-slate-300 bg-slate-50',
      badgeClass: 'text-slate-700 bg-slate-200/70 border-slate-300',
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
    <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200 p-6 sm:p-11 shadow-sm text-center">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="relative z-10 max-w-xl mx-auto space-y-6"
      >
        <motion.div variants={itemVariants} className="flex justify-center">
          <BrandLogos variant="light" size="sm" />
        </motion.div>

        <motion.div variants={itemVariants} className="flex justify-center">
          <div className="w-16 h-16 rounded-2xl bg-orange-600 text-white flex items-center justify-center shadow-sm">
            <Trophy className="w-8 h-8" />
          </div>
        </motion.div>

        <motion.div variants={itemVariants}>
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
            Scoring &amp; Winner Selection Submitted
          </span>
        </motion.div>

        <motion.div variants={itemVariants} className="space-y-2.5">
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Thank You for Being Part of Python Clash
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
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
                  <div className="text-base font-extrabold text-slate-900 truncate">
                    {slot.data?.teamName || '—'}
                  </div>
                  {typeof slot.data?.score === 'number' && (
                    <div className="text-xs font-mono font-semibold text-orange-600">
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
          className="pt-2 flex items-center justify-center gap-2 text-xs text-slate-500"
        >
          <Lock className="w-3.5 h-3.5 text-slate-400" />
          <span>
            Finalized results are read-only and synced to the Admin Dashboard.
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
}
