import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Trophy,
} from 'lucide-react';
import LotEmblem from '../emblems/LotEmblem';
import { resolveTeamLot } from '../../data/lotIdentities';

export default function JudgeWinnerConfirmation({
  firstPlace,
  secondPlace,
  overrodeAutoRank,
  tieBreakerNote,
  onBack,
  onConfirmSubmit,
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const prefersReduced = useReducedMotion();

  const rows = [
    {
      position: 'First Prize (1st Place)',
      team: firstPlace,
      badge: 'bg-amber-400/15 text-amber-300 border-amber-400/35',
    },
    {
      position: 'Second Prize (2nd Place)',
      team: secondPlace,
      badge: 'bg-white/[0.08] text-zinc-200 border-white/15',
    },
  ];

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await onConfirmSubmit();
    } catch (err) {
      setError(
        err?.message || 'Failed to finalize winners. Please try again.'
      );
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      <button
        type="button"
        disabled={submitting}
        onClick={onBack}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B0E14] border border-white/10 text-xs font-bold text-zinc-300 hover:text-white cursor-pointer disabled:opacity-50"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Edit Winner Selection
      </button>

      <div className="rounded-2xl bg-[#0B0E14] border border-white/[0.08] p-5 sm:p-7 space-y-5">
        <div className="text-center">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-[#050608] flex items-center justify-center shadow-md mb-3">
            <Trophy className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-extrabold text-[#F8F9FA]">
            Confirm Final Winners
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Verify First and Second Place before publishing and locking all
            Python Clash judging records.
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#050608] border-b border-white/[0.08] text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                <th className="py-3 px-4">Position</th>
                <th className="py-3 px-4">Team</th>
                <th className="py-3 px-4 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {rows.map((r) => (
                <tr key={r.position} className="bg-[#0B0E14]">
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold border ${r.badge}`}
                    >
                      {r.position}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-sm sm:text-base font-extrabold text-[#F8F9FA]">
                    <div className="flex items-center gap-2.5">
                      <LotEmblem
                        lot={resolveTeamLot(r.team)}
                        size={28}
                        className="shrink-0"
                      />
                      <span>{r.team?.teamName || '—'}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-base font-black text-orange-300">
                    {r.team?.totalScore ?? r.team?.score ?? '—'} / 100
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {overrodeAutoRank && (
          <div className="rounded-xl bg-orange-500/10 border border-orange-400/35 p-3.5 text-xs text-orange-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-orange-300" />
            <span>
              Confirmed override of automatic ranking order.
              {tieBreakerNote ? ` Note: "${tieBreakerNote}"` : ''}
            </span>
          </div>
        )}

        <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3.5 text-xs text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
          <span>
            Once confirmed, winner selection and all team scores are permanently
            locked and immediately visible on the Admin Dashboard.
          </span>
        </div>

        {error && (
          <div className="rounded-xl bg-[#EF6464]/10 border border-[#EF6464]/35 p-3 text-xs text-[#EF6464] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-[#050608] font-extrabold text-sm hover:brightness-110 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Publishing Official Winners...
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Confirm &amp; Publish Official Winners
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
}
