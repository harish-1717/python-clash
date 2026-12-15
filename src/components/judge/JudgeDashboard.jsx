import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Trophy,
} from 'lucide-react';

export default function JudgeDashboard({
  teams,
  scoresMap,
  config,
  finalWinners,
  onStartScoring,
  onViewThankYou,
}) {
  const prefersReduced = useReducedMotion();

  const totalTeams = teams.length;
  const scoredCount = teams.filter((t) => Boolean(scoresMap[t.teamId])).length;
  const remainingCount = Math.max(0, totalTeams - scoredCount);
  const progressPct =
    totalTeams > 0 ? Math.round((scoredCount / totalTeams) * 100) : 0;
  const isFinalized = Boolean(finalWinners?.finalized);

  return (
    <motion.div
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      {/* Hero Welcome Card */}
      <div className="relative overflow-hidden rounded-3xl bg-white border border-orange-200/85 p-6 sm:p-8 shadow-[0_18px_50px_rgba(249,115,22,0.08)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full opacity-60 blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(251,146,60,0.22) 0%, rgba(251,191,36,0.12) 60%, transparent 80%)',
          }}
        />

        <div className="relative z-10 space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-[11px] font-extrabold uppercase tracking-[0.18em] text-orange-700">
            DEXUS · Python Clash
          </span>

          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-stone-900">
            Welcome to the Judging Workspace
          </h1>

          <p className="text-sm sm:text-base text-stone-600 max-w-xl leading-relaxed">
            Evaluate each competing team fairly using their team name and score
            between <strong>0</strong> and{' '}
            <strong>{config?.maxScore ?? 100}</strong>, then explicitly select
            First, Second, and Third place.
          </p>
        </div>

        {/* Animated Progress Strip */}
        <div className="relative z-10 mt-6 pt-5 border-t border-orange-100 space-y-3">
          <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-stone-700">
            <span>Scoring Completion</span>
            <span className="font-mono text-orange-600">
              {scoredCount} of {totalTeams} teams ({progressPct}%)
            </span>
          </div>

          <div className="h-3 w-full rounded-full bg-orange-100 overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-orange-500"
              initial={{ width: '0%' }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
          </div>
        </div>
      </div>

      {/* Animated Statistics Grid */}
      <div className="grid grid-cols-3 gap-3">
        {[
          {
            label: 'Total Teams',
            value: totalTeams,
            icon: ClipboardCheck,
            tone: 'text-stone-900 bg-white border-orange-200/80',
            iconTone: 'text-orange-600 bg-orange-50',
          },
          {
            label: 'Scored',
            value: scoredCount,
            icon: CheckCircle2,
            tone: 'text-emerald-900 bg-white border-emerald-200/90',
            iconTone: 'text-emerald-600 bg-emerald-50',
          },
          {
            label: 'Remaining',
            value: remainingCount,
            icon: Clock,
            tone: 'text-amber-900 bg-white border-amber-200/90',
            iconTone: 'text-amber-600 bg-amber-50',
          },
        ].map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.07 }}
              className={`rounded-2xl border p-4 shadow-sm flex flex-col justify-between gap-2 ${stat.tone}`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center ${stat.iconTone}`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-black font-mono">
                  {stat.value}
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mt-0.5">
                  {stat.label}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Scoring Instructions */}
      <div className="rounded-3xl bg-white border border-orange-200/80 p-5 sm:p-6 shadow-sm space-y-3">
        <h2 className="text-xs font-extrabold uppercase tracking-[0.2em] text-orange-600">
          Judging Guidelines
        </h2>
        <ul className="space-y-2 text-xs sm:text-sm text-stone-700">
          <li className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-700 font-mono text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
              1
            </span>
            <span>
              Only team names are shown during evaluation to keep judging fair
              and unbiased.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-700 font-mono text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
              2
            </span>
            <span>
              Enter numeric scores from <strong>0</strong> to{' '}
              <strong>{config?.maxScore ?? 100}</strong> using the keyboard or
              quick adjustment buttons.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-700 font-mono text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
              3
            </span>
            <span>
              After scoring, review the reference leaderboard and explicitly
              assign <strong>First</strong>, <strong>Second</strong>, and{' '}
              <strong>Third</strong> place trophies.
            </span>
          </li>
        </ul>
      </div>

      {/* Primary CTA */}
      {isFinalized ? (
        <button
          type="button"
          onClick={onViewThankYou}
          className="w-full min-h-[56px] rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500 text-white text-base font-extrabold shadow-[0_12px_32px_rgba(249,115,22,0.28)] hover:shadow-[0_14px_38px_rgba(249,115,22,0.38)] flex items-center justify-center gap-2.5 cursor-pointer transition-all"
        >
          <Trophy className="w-5 h-5" />
          View Finalized Winners & Thank You
        </button>
      ) : (
        <button
          type="button"
          onClick={onStartScoring}
          className="w-full min-h-[56px] rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500 text-white text-base font-extrabold shadow-[0_12px_32px_rgba(249,115,22,0.28)] hover:shadow-[0_14px_38px_rgba(249,115,22,0.38)] flex items-center justify-center gap-2.5 cursor-pointer transition-all"
        >
          <span>{scoredCount > 0 ? 'Continue Scoring' : 'Start Scoring'}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      )}
    </motion.div>
  );
}
