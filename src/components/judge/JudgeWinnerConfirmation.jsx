import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  AlertTriangle,
  Trophy,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import LotEmblem from '../emblems/LotEmblem';
import { resolveTeamLot } from '../../data/lotIdentities';

export default function JudgeWinnerConfirmation({
  selections,
  onBack,
  onConfirmSubmit,
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const prefersReduced = useReducedMotion();

  const rows = [
    {
      position: 'First Place',
      team: selections.firstPlace,
      badge: 'bg-amber-100 text-amber-800 border-amber-300',
    },
    {
      position: 'Second Place',
      team: selections.secondPlace,
      badge: 'bg-slate-100 text-slate-700 border-slate-300',
    },
    {
      position: 'Third Place',
      team: selections.thirdPlace,
      badge: 'bg-orange-100 text-orange-800 border-orange-300',
    },
  ];

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await onConfirmSubmit();
    } catch (err) {
      setError(err?.message || 'Failed to finalize winners. Please try again.');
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
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-orange-200 text-xs font-bold text-zinc-700 hover:bg-orange-50 cursor-pointer disabled:opacity-50"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Edit Winner Selection
      </button>

      <div className="rounded-3xl bg-white border border-orange-200/90 p-5 sm:p-7 shadow-[0_14px_40px_rgba(249,115,22,0.08)] space-y-5">
        <div className="text-center">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-md mb-3">
            <Trophy className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-black text-zinc-900">
            Confirm Final Winners
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Verify First, Second, and Third place before locking the official
            DEXUS Python Clash results.
          </p>
        </div>

        {/* Summary Table */}
        <div className="rounded-2xl border border-orange-200/80 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-orange-50/80 border-b border-orange-200/70 text-[11px] font-extrabold uppercase tracking-wider text-zinc-600">
                <th className="py-3 px-4">Position</th>
                <th className="py-3 px-4">Team</th>
                <th className="py-3 px-4 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-orange-100">
              {rows.map((r) => (
                <tr key={r.position} className="bg-white">
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${r.badge}`}
                    >
                      {r.position}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-sm sm:text-base font-black text-zinc-900">
                    <div className="flex items-center gap-2.5">
                      <LotEmblem
                        lot={resolveTeamLot(r.team)}
                        size={28}
                        className="shrink-0"
                      />
                      <span>{r.team?.teamName || '—'}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-base font-black text-orange-600">
                    {r.team?.score ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Finalization Warning */}
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-extrabold">Finalization Notice</p>
            <p className="mt-0.5 text-amber-900/90">
              Submitting will permanently finalize the winner announcement for
              Python Clash. You will not be able to submit duplicate winner
              records afterward.
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-center gap-2 text-xs sm:text-sm font-semibold text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className="w-full min-h-[54px] rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500 text-white text-base font-extrabold shadow-[0_12px_30px_rgba(249,115,22,0.3)] hover:shadow-[0_14px_36px_rgba(249,115,22,0.4)] flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer transition-all"
        >
          {submitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Finalizing Winners...
            </>
          ) : (
            <>
              <CheckCircle2 className="w-5 h-5" />
              Confirm & Submit Winners
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
}
