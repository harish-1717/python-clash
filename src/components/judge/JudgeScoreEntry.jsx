import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Loader2,
  ArrowRight,
  Lock,
  Sparkles,
} from 'lucide-react';
import { validateScoreInput } from '../../firebase/judgeService';
import LotEmblem from '../emblems/LotEmblem';
import { resolveTeamLot } from '../../data/lotIdentities';

export default function JudgeScoreEntry({
  teams,
  scoresMap,
  config,
  isAdmin,
  onSaveScore,
  onContinueToWinners,
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [drafts, setDrafts] = useState({});
  const [fieldError, setFieldError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const prefersReduced = useReducedMotion();

  const maxScore = config?.maxScore ?? 100;
  const allowEdit = isAdmin || config?.allowJudgeScoreEdit !== false;

  const activeTeam = teams[activeIndex] || null;
  const savedRecord = activeTeam ? scoresMap[activeTeam.teamId] || null : null;

  // Keep draft synced with saved score when visiting a team that has no unsaved draft
  const currentInput = useMemo(() => {
    if (!activeTeam) return '';
    if (Object.prototype.hasOwnProperty.call(drafts, activeTeam.teamId)) {
      return drafts[activeTeam.teamId];
    }
    return savedRecord ? String(savedRecord.score) : '';
  }, [activeTeam, drafts, savedRecord]);

  useEffect(() => {
    setFieldError('');
    setConfirming(false);
  }, [activeIndex]);

  const scoredCount = useMemo(
    () => teams.filter((t) => Boolean(scoresMap[t.teamId])).length,
    [teams, scoresMap]
  );
  const remainingCount = Math.max(0, teams.length - scoredCount);
  const progressPct =
    teams.length > 0 ? Math.round((scoredCount / teams.length) * 100) : 0;

  const canProceedToWinners =
    teams.length > 0 &&
    (remainingCount === 0 || Boolean(config?.allowIncompleteScoring));

  const isLockedForEdit = Boolean(savedRecord) && !allowEdit;

  const updateDraft = (val) => {
    if (!activeTeam || isLockedForEdit) return;
    setFieldError('');
    setConfirming(false);
    setSaveSuccessMsg('');
    setDrafts((prev) => ({ ...prev, [activeTeam.teamId]: val }));
  };

  const handleAdjust = (delta) => {
    if (!activeTeam || isLockedForEdit || saving) return;
    const raw = String(currentInput).trim();
    const base =
      raw === ''
        ? 0
        : /^-?\d+(\.\d+)?$/.test(raw)
          ? Number(raw)
          : 0;
    const next = Math.min(maxScore, Math.max(0, base + delta));
    updateDraft(String(next));
  };

  const handleRequestSave = () => {
    if (!activeTeam || saving || isLockedForEdit) return;
    const check = validateScoreInput(currentInput, maxScore);
    if (!check.valid) {
      setFieldError(check.error);
      setConfirming(false);
      return;
    }
    setFieldError('');
    setConfirming(true);
  };

  const handleConfirmSave = async () => {
    if (!activeTeam || saving || isLockedForEdit) return;
    const check = validateScoreInput(currentInput, maxScore);
    if (!check.valid) {
      setFieldError(check.error);
      setConfirming(false);
      return;
    }

    setSaving(true);
    setFieldError('');
    try {
      await onSaveScore({
        teamId: activeTeam.teamId,
        teamName: activeTeam.teamName,
        score: check.value,
      });

      setConfirming(false);
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[activeTeam.teamId];
        return next;
      });
      setSaveSuccessMsg(
        `Saved ${check.value} / ${maxScore} for ${activeTeam.teamName}`
      );

      // Automatically move to the next unscored team if available
      const nextUnscoredIdx = teams.findIndex(
        (t, idx) =>
          idx !== activeIndex &&
          t.teamId !== activeTeam.teamId &&
          !scoresMap[t.teamId]
      );
      if (nextUnscoredIdx !== -1) {
        setTimeout(() => {
          setActiveIndex(nextUnscoredIdx);
        }, 450);
      }
    } catch (err) {
      setFieldError(err?.message || 'Failed to save score. Please retry.');
    } finally {
      setSaving(false);
    }
  };

  if (teams.length === 0) {
    return (
      <div className="rounded-3xl bg-white border border-orange-200/80 p-8 text-center shadow-sm">
        <p className="text-base font-bold text-zinc-900">
          No teams available for scoring yet
        </p>
        <p className="mt-1.5 text-sm text-zinc-500">
          An administrator must sync the registered teams before judges can enter
          scores.
        </p>
      </div>
    );
  }

  const parsedCurrent = validateScoreInput(currentInput, maxScore);
  const isAlreadySameAsSaved =
    savedRecord &&
    parsedCurrent.valid &&
    parsedCurrent.value === savedRecord.score;

  return (
    <div className="space-y-4">
      {/* Scoring Progress Card */}
      <div className="rounded-2xl bg-white border border-orange-200/80 p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-zinc-700">
          <span>
            <span className="text-orange-600 font-bold">{scoredCount}</span> of{' '}
            <span className="font-bold text-zinc-900">{teams.length}</span>{' '}
            teams scored
          </span>
          <span className="text-zinc-500 font-mono">
            Range: 0 – {maxScore}
          </span>
        </div>

        <div className="mt-2.5 h-2.5 w-full rounded-full bg-orange-100 overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-orange-500"
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>

        {/* Team Switcher Pills (Team Names ONLY — zero participant info) */}
        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
          {teams.map((t, idx) => {
            const isScored = Boolean(scoresMap[t.teamId]);
            const isCurrent = idx === activeIndex;
            return (
              <button
                key={t.teamId}
                type="button"
                onClick={() => {
                  setSaveSuccessMsg('');
                  setActiveIndex(idx);
                }}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer min-h-[38px] ${
                  isCurrent
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                    : isScored
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                      : 'bg-orange-50/70 text-zinc-700 border border-orange-200/70 hover:bg-orange-100/70'
                }`}
              >
                {isScored ? (
                  <CheckCircle2
                    className={`w-3.5 h-3.5 ${
                      isCurrent ? 'text-white' : 'text-emerald-600'
                    }`}
                  />
                ) : null}
                <LotEmblem lot={resolveTeamLot(t)} size={18} className="shrink-0" />
                <span className="truncate max-w-[140px]">{t.teamName}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Mobile-First Score Entry Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTeam.teamId}
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="rounded-3xl bg-white border border-orange-200/90 p-5 sm:p-6 shadow-[0_14px_40px_rgba(249,115,22,0.08)]"
        >
          {/* Team Header (Team Name + Emblem ONLY) */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <LotEmblem
                lot={resolveTeamLot(activeTeam)}
                size={46}
                animated={!prefersReduced}
                className="shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange-500">
                  Team {activeIndex + 1} of {teams.length}
                </div>
                <h2 className="mt-0.5 text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 break-words">
                  {activeTeam.teamName}
                </h2>
              </div>
            </div>

            {savedRecord ? (
              <span className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Saved: {savedRecord.score}
              </span>
            ) : (
              <span className="shrink-0 inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                Unscored
              </span>
            )}
          </div>

          {/* Large Numeric Score Input */}
          <div className="mt-5">
            <label
              htmlFor="judge-score-input"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2 text-center"
            >
              Enter Score (0 – {maxScore})
            </label>
            <input
              id="judge-score-input"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              disabled={isLockedForEdit || saving}
              value={currentInput}
              onChange={(e) => updateDraft(e.target.value)}
              placeholder="0"
              className={`w-full py-4 px-4 rounded-2xl text-center text-4xl sm:text-5xl font-black font-mono tracking-tight outline-none transition-all border-2 ${
                fieldError
                  ? 'border-red-400 bg-red-50/40 text-red-700'
                  : isLockedForEdit
                    ? 'border-zinc-200 bg-zinc-50 text-zinc-500'
                    : 'border-orange-200 bg-orange-50/30 text-zinc-900 focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-500/15'
              }`}
            />

            {fieldError && (
              <div className="mt-2.5 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-red-600">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{fieldError}</span>
              </div>
            )}

            {isLockedForEdit && (
              <div className="mt-2.5 flex items-center justify-center gap-1.5 text-xs font-semibold text-zinc-500">
                <Lock className="w-3.5 h-3.5" />
                <span>Score editing is locked by administrator.</span>
              </div>
            )}
          </div>

          {/* Four Touch-Friendly Adjustment Buttons: -10, -1, +1, +10 */}
          <div className="mt-4 grid grid-cols-4 gap-2.5">
            {[-10, -1, 1, 10].map((delta) => {
              const label = delta > 0 ? `+${delta}` : String(delta);
              const numericCurrent = Number(currentInput);
              const atLowerBound =
                delta < 0 &&
                Number.isFinite(numericCurrent) &&
                currentInput !== '' &&
                numericCurrent <= 0;
              const atUpperBound =
                delta > 0 &&
                Number.isFinite(numericCurrent) &&
                currentInput !== '' &&
                numericCurrent >= maxScore;

              return (
                <button
                  key={label}
                  type="button"
                  disabled={isLockedForEdit || saving || atLowerBound || atUpperBound}
                  onClick={() => handleAdjust(delta)}
                  className="min-h-[50px] rounded-2xl font-mono text-base sm:text-lg font-extrabold border border-orange-200 bg-orange-50/60 text-orange-900 hover:bg-orange-100 active:scale-[0.97] transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Confirmation Step or Primary Save Score Button */}
          <div className="mt-5">
            {confirming ? (
              <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 space-y-3">
                <p className="text-sm font-bold text-zinc-900 text-center">
                  {savedRecord
                    ? `Update ${activeTeam.teamName}'s saved score from ${savedRecord.score} to ${currentInput}?`
                    : `Save score ${currentInput} for ${activeTeam.teamName}?`}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setConfirming(false)}
                    className="min-h-[48px] rounded-xl border border-zinc-300 bg-white text-zinc-700 text-sm font-bold hover:bg-zinc-50 cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleConfirmSave}
                    className="min-h-[48px] rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white text-sm font-extrabold shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving...
                      </>
                    ) : savedRecord ? (
                      'Confirm Update'
                    ) : (
                      'Confirm Save'
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={isLockedForEdit || saving || isAlreadySameAsSaved}
                onClick={handleRequestSave}
                className="w-full min-h-[54px] rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500 text-white text-base font-extrabold shadow-[0_10px_28px_rgba(249,115,22,0.28)] hover:shadow-[0_12px_32px_rgba(249,115,22,0.38)] active:scale-[0.99] transition-all disabled:opacity-45 disabled:shadow-none cursor-pointer"
              >
                {savedRecord
                  ? isAlreadySameAsSaved
                    ? 'Score Saved'
                    : 'Update Score'
                  : 'Save Score'}
              </button>
            )}
          </div>

          {saveSuccessMsg && (
            <div className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-700">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{saveSuccessMsg}</span>
            </div>
          )}

          {/* Previous / Next Team Navigation */}
          <div className="mt-5 pt-4 border-t border-orange-100 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => {
                setSaveSuccessMsg('');
                setActiveIndex((i) => Math.max(0, i - 1));
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>

            <button
              type="button"
              disabled={activeIndex >= teams.length - 1}
              onClick={() => {
                setSaveSuccessMsg('');
                setActiveIndex((i) => Math.min(teams.length - 1, i + 1));
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Continue to Winner Selection Footer */}
      <div className="rounded-2xl bg-white border border-orange-200/80 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-xs text-zinc-600">
          {remainingCount === 0 ? (
            <span className="font-bold text-emerald-700">
              All {teams.length} teams have been scored. Ready for winner
              selection.
            </span>
          ) : (
            <span>
              <strong className="text-orange-600">{remainingCount}</strong>{' '}
              {remainingCount === 1 ? 'team remains' : 'teams remain'} unscored.
              {config?.allowIncompleteScoring
                ? ' (Incomplete scoring enabled by admin)'
                : ' Score all teams to continue.'}
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!canProceedToWinners}
          onClick={onContinueToWinners}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-zinc-900 text-white text-sm font-extrabold hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          Continue to Winner Selection
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
