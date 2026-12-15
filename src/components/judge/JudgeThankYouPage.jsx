import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Trophy, CheckCircle2, Heart } from 'lucide-react';
import BrandLogos from '../BrandLogos';
import LotEmblem from '../emblems/LotEmblem';
import { resolveTeamLot } from '../../data/lotIdentities';

const PARTICLES = [
  { left: '10%', top: '16%', size: 7, delay: 0.1 },
  { left: '24%', top: '10%', size: 9, delay: 0.35 },
  { left: '46%', top: '12%', size: 6, delay: 0.7 },
  { left: '72%', top: '11%', size: 8, delay: 0.25 },
  { left: '88%', top: '20%', size: 7, delay: 0.55 },
  { left: '16%', top: '78%', size: 6, delay: 0.45 },
  { left: '82%', top: '74%', size: 8, delay: 0.85 },
];

export default function JudgeThankYouPage({ finalWinners }) {
  const prefersReduced = useReducedMotion();

  const podium = [
    {
      label: 'First Place',
      data: finalWinners?.firstPlace,
      style: 'border-amber-300 bg-amber-50/75 text-amber-950',
    },
    {
      label: 'Second Place',
      data: finalWinners?.secondPlace,
      style: 'border-stone-300 bg-stone-50/85 text-stone-900',
    },
    {
      label: 'Third Place',
      data: finalWinners?.thirdPlace,
      style: 'border-orange-300 bg-orange-50/75 text-orange-950',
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
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#FFFDF9] via-[#FFF8F0] to-[#FFEFDF]/70 border border-orange-200/85 p-6 sm:p-11 shadow-[0_24px_70px_rgba(234,88,12,0.12)] text-center">
      {/* Soft glowing orange & gold ambient lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[460px] h-[300px] rounded-full opacity-75 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(251,146,60,0.18) 55%, transparent 78%)',
        }}
      />

      {/* Subtle floating decorative particles */}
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
            animate={{ y: [-6, 8, -6], opacity: [0.25, 0.72, 0.25] }}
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
        {/* Subtle DEXUS branding */}
        <motion.div variants={itemVariants} className="flex justify-center">
          <BrandLogos variant="light" size="sm" />
        </motion.div>

        {/* Animated Trophy Illustration */}
        <motion.div variants={itemVariants} className="flex justify-center">
          <motion.div
            animate={prefersReduced ? {} : { y: [-3, 3, -3] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400 via-orange-400 to-amber-500 text-white flex items-center justify-center shadow-[0_18px_42px_rgba(245,158,11,0.35)]"
          >
            <Trophy className="w-10 h-10" />
          </motion.div>
        </motion.div>

        {/* Confirmation Pill */}
        <motion.div variants={itemVariants}>
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
            Judging &amp; Winner Submission Complete
          </span>
        </motion.div>

        {/* Main Appreciation Heading & Message (NO username, email, or account ID) */}
        <motion.div variants={itemVariants} className="space-y-3">
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600 bg-clip-text text-transparent">
            THANK YOU!
          </h1>
          <p className="text-base sm:text-lg font-bold text-stone-900">
            Thank you for accepting our invitation and being part of DEXUS.
          </p>
          <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
            Your time, expertise, and valuable contribution helped make this
            competition meaningful. We truly appreciate your participation and
            support.
          </p>
        </motion.div>

        {/* Finalized Podium Snapshot (Team Names & Scores ONLY) */}
        <motion.div
          variants={itemVariants}
          className="pt-1 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left"
        >
          {podium.map((slot) => (
            <div
              key={slot.label}
              className={`rounded-2xl border p-4 shadow-xs flex items-center gap-3 ${slot.style}`}
            >
              <LotEmblem
                lot={resolveTeamLot(slot.data)}
                size={34}
                className="shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider opacity-75">
                  {slot.label}
                </div>
                <div className="mt-0.5 text-base font-black truncate">
                  {slot.data?.teamName || '—'}
                </div>
                <div className="mt-0.5 text-xs font-mono font-bold opacity-80">
                  Score: {slot.data?.score ?? '—'}
                </div>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Closing Message */}
        <motion.div
          variants={itemVariants}
          className="pt-2 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold text-orange-700"
        >
          <Heart className="w-3.5 h-3.5 fill-orange-500 text-orange-500" />
          <span>With gratitude, Team DEXUS</span>
        </motion.div>
      </motion.div>
    </div>
  );
}
