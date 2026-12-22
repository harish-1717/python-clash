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
      badge: 'bg-amber-100 text-amber-800 border-amber-300',
    },
    {
      position: 'Second Prize (2nd Place)',
      team: secondPlace,
      badge: 'bg-slate-100 text-slate-700 border-slate-300',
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
        className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-50 shadow-2xs cursor-pointer disabled:opacity-50"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Edit Winner Selection
      </button>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 sm:p-7 space-y-5">
        <div className="text-center">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-orange-600 text-white flex items-center justify-center shadow-xs mb-3">
            <Trophy className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900">
            Confirm Final Winners
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Verify First and Second Place before publishing and locking all
            Python Clash judging records.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Position</th>
                <th className="py-3 px-4">Team</th>
                <th className="py-3 px-4 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.position} className="bg-white">
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold border ${r.badge}`}
                    >
                      {r.position}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-sm sm:text-base font-extrabold text-slate-900">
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
                    {r.team?.totalScore ?? r.team?.score ?? '—'} / 100
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {overrodeAutoRank && (
          <div className="rounded-xl bg-orange-50 border border-orange-200 p-3.5 text-xs text-orange-800 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-orange-600" />
            <span>
              Confirmed override of automatic ranking order.
              {tieBreakerNote ? ` Note: "${tieBreakerNote}"` : ''}
            </span>
          </div>
        )}

        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-800 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <span>
            Once confirmed, winner selection and all team scores are permanently
            locked and immediately visible on the Admin Dashboard.
          </span>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className="w-full min-h-[48px] py-3.5 px-6 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-sm shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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
