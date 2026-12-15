import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Trophy,
  ArrowLeft,
  ArrowRight,
  Check,
  X,
  AlertCircle,
} from 'lucide-react';
import { validateWinnerSelection } from '../../firebase/judgeService';
import LotEmblem from '../emblems/LotEmblem';
import { resolveTeamLot } from '../../data/lotIdentities';

const PODIUM_SLOTS = [
  {
    key: 'firstPlace',
    title: 'First Place',
    medal: 'Gold Trophy',
    ringClass: 'border-amber-400 bg-gradient-to-b from-amber-50 to-white',
    glowStyle: '0 14px 36px rgba(245, 158, 11, 0.22)',
    iconBg: 'bg-gradient-to-br from-amber-400 to-yellow-500 text-white',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  {
    key: 'secondPlace',
    title: 'Second Place',
    medal: 'Silver Trophy',
    ringClass: 'border-slate-300 bg-gradient-to-b from-slate-50 to-white',
    glowStyle: '0 12px 30px rgba(148, 163, 184, 0.22)',
    iconBg: 'bg-gradient-to-br from-slate-400 to-zinc-500 text-white',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  {
    key: 'thirdPlace',
    title: 'Third Place',
    medal: 'Bronze Trophy',
    ringClass: 'border-orange-300 bg-gradient-to-b from-orange-50 to-white',
    glowStyle: '0 12px 30px rgba(217, 119, 6, 0.2)',
    iconBg: 'bg-gradient-to-br from-orange-500 to-amber-700 text-white',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-300',
  },
];

export default function JudgeWinnerSelection({
  teams,
  scoresMap,
  selections,
  onChangeSelection,
  onBackToScoring,
  onProceedToConfirm,
}) {
  const [pickingSlot, setPickingSlot] = useState(null);
  const prefersReduced = useReducedMotion();

  const leaderboard = useMemo(() => {
    const rows = teams.map((t) => {
      const rec = scoresMap[t.teamId];
      return {
        teamId: t.teamId,
        teamName: t.teamName,
        lot: resolveTeamLot(t),
        score: rec ? rec.score : null,
      };
    });

    rows.sort((a, b) => {
      if (a.score === null && b.score === null) {
        return a.teamName.localeCompare(b.teamName);
      }
      if (a.score === null) return 1;
      if (b.score === null) return -1;
      if (b.score !== a.score) return b.score - a.score;
      return a.teamName.localeCompare(b.teamName);
    });

    // Standard competition ranking (1, 1, 3) so ties are visible and never auto-broken
    let currentRank = 1;
    return rows.map((row, idx) => {
      if (
        idx > 0 &&
        row.score !== null &&
        rows[idx - 1].score !== null &&
        row.score < rows[idx - 1].score
      ) {
        currentRank = idx + 1;
      }
      const isTied =
        row.score !== null &&
        ((idx > 0 && rows[idx - 1].score === row.score) ||
          (idx < rows.length - 1 && rows[idx + 1].score === row.score));

      return {
        ...row,
        rank: row.score === null ? '—' : currentRank,
        isTied,
      };
    });
  }, [teams, scoresMap]);

  const validation = validateWinnerSelection({
    firstPlaceId: selections.firstPlace?.teamId,
    secondPlaceId: selections.secondPlace?.teamId,
    thirdPlaceId: selections.thirdPlace?.teamId,
  });

  const assignedSlotByTeam = useMemo(() => {
    const map = {};
    if (selections.firstPlace) map[selections.firstPlace.teamId] = 'First Place';
    if (selections.secondPlace) map[selections.secondPlace.teamId] = 'Second Place';
    if (selections.thirdPlace) map[selections.thirdPlace.teamId] = 'Third Place';
    return map;
  }, [selections]);

  const activeSlotMeta = PODIUM_SLOTS.find((s) => s.key === pickingSlot) || null;

  return (
    <div className="space-y-5">
      {/* Header + Back */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToScoring}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-orange-200 text-xs font-bold text-zinc-700 hover:bg-orange-50 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Scores
        </button>
        <span className="text-xs font-semibold text-zinc-500">
          Tap each trophy to assign a team
        </span>
      </div>

      {/* Three Distinct Trophy Presentation Areas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {PODIUM_SLOTS.map((slot, idx) => {
          const chosen = selections[slot.key];
          return (
            <motion.button
              key={slot.key}
              type="button"
              onClick={() => setPickingSlot(slot.key)}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.08 }}
              whileTap={prefersReduced ? {} : { scale: 0.98 }}
              style={{ boxShadow: chosen ? slot.glowStyle : undefined }}
              className={`relative rounded-3xl border-2 p-5 text-center flex flex-col items-center justify-between min-h-[195px] transition-all cursor-pointer ${
                chosen
                  ? slot.ringClass
                  : 'border-dashed border-orange-200 bg-white/90 hover:border-orange-400'
              }`}
            >
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${slot.badgeClass}`}
              >
                {slot.title}
              </span>

              <motion.div
                animate={
                  prefersReduced
                    ? {}
                    : { y: chosen ? [-2, 3, -2] : [0, -2, 0] }
                }
                transition={{
                  duration: 3.2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: idx * 0.3,
                }}
                className={`my-3 w-14 h-14 rounded-2xl flex items-center justify-center shadow-md ${slot.iconBg}`}
              >
                <Trophy className="w-7 h-7" />
              </motion.div>

              <AnimatePresence mode="wait">
                {chosen ? (
                  <motion.div
                    key={chosen.teamId}
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    className="w-full flex flex-col items-center gap-1.5"
                  >
                    <LotEmblem
                      lot={resolveTeamLot(chosen)}
                      size={40}
                      animated={!prefersReduced}
                    />
                    <div className="text-base font-black text-zinc-900 truncate max-w-full">
                      {chosen.teamName}
                    </div>
                    <div className="text-xs font-mono font-bold text-orange-600">
                      Score: {chosen.score ?? '—'} · Tap to change
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-xs font-bold text-zinc-500"
                  >
                    Tap to select {slot.medal}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>

      {/* Reference Leaderboard (Rank, Team Name, Score ONLY) */}
      <div className="rounded-3xl bg-white border border-orange-200/80 overflow-hidden shadow-sm">
        <div className="px-5 py-3.5 border-b border-orange-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-zinc-900">
              Score Leaderboard (Reference Only)
            </h3>
            <p className="text-[11px] text-zinc-500">
              Ties are not auto-resolved. Explicitly assign 1st, 2nd, and 3rd
              above.
            </p>
          </div>
        </div>

        <div className="divide-y divide-orange-100/70">
          {leaderboard.map((row) => {
            const assignedLabel = assignedSlotByTeam[row.teamId];
            return (
              <div
                key={row.teamId}
                className="flex items-center justify-between gap-3 px-5 py-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-orange-50 border border-orange-200 text-xs font-mono font-bold text-orange-800 flex items-center justify-center shrink-0">
                    {row.rank}
                  </span>
                  <LotEmblem lot={row.lot} size={26} className="shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-zinc-900 truncate">
                      {row.teamName}
                    </div>
                    <div className="flex items-center gap-2 text-[11px]">
                      {row.isTied && (
                        <span className="text-amber-700 font-semibold">
                          Tied score
                        </span>
                      )}
                      {assignedLabel && (
                        <span className="text-emerald-700 font-bold">
                          Selected: {assignedLabel}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-base font-mono font-black text-zinc-900 shrink-0">
                  {row.score !== null ? row.score : '—'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Proceed to Confirmation */}
      <div className="rounded-2xl bg-white border border-orange-200/80 p-4 shadow-sm space-y-3">
        {!validation.valid && (
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{validation.error}</span>
          </div>
        )}
        <button
          type="button"
          disabled={!validation.valid}
          onClick={onProceedToConfirm}
          className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500 text-white text-base font-extrabold shadow-md hover:shadow-lg flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
        >
          Review & Confirm Winners
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Mobile-Friendly Bottom Sheet Team Selector */}
      <AnimatePresence>
        {activeSlotMeta && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setPickingSlot(null)}
          >
            <motion.div
              initial={prefersReduced ? { opacity: 1 } : { y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { y: 40, opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md max-h-[80vh] bg-white rounded-t-3xl sm:rounded-3xl border border-orange-200 overflow-hidden flex flex-col shadow-2xl"
            >
              <div className="px-5 py-4 border-b border-orange-100 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-orange-500">
                    {activeSlotMeta.medal}
                  </div>
                  <h4 className="text-lg font-black text-zinc-900">
                    Select {activeSlotMeta.title}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setPickingSlot(null)}
                  className="w-9 h-9 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-y-auto p-3 space-y-2">
                {leaderboard.map((row) => {
                  const currentSelectedForThisSlot =
                    selections[activeSlotMeta.key]?.teamId === row.teamId;
                  const takenByOther =
                    !currentSelectedForThisSlot &&
                    Boolean(assignedSlotByTeam[row.teamId]);

                  return (
                    <button
                      key={row.teamId}
                      type="button"
                      disabled={takenByOther}
                      onClick={() => {
                        onChangeSelection(activeSlotMeta.key, {
                          teamId: row.teamId,
                          teamName: row.teamName,
                          lot: row.lot,
                          score: row.score ?? 0,
                        });
                        setPickingSlot(null);
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        currentSelectedForThisSlot
                          ? 'bg-orange-50 border-orange-400 text-zinc-900'
                          : takenByOther
                            ? 'bg-zinc-50 border-zinc-200 text-zinc-400 opacity-60 cursor-not-allowed'
                            : 'bg-white border-zinc-200 hover:border-orange-300 hover:bg-orange-50/40 text-zinc-900'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <LotEmblem lot={row.lot} size={28} className="shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold truncate">
                            {row.teamName}
                          </div>
                          {takenByOther && (
                            <div className="text-[11px] font-semibold text-zinc-500">
                              Already assigned to {assignedSlotByTeam[row.teamId]}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-sm font-black text-orange-600">
                          {row.score !== null ? row.score : '—'}
                        </span>
                        {currentSelectedForThisSlot && (
                          <Check className="w-4 h-4 text-orange-600" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
