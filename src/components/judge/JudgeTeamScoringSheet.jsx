import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Clock,
  Lock,
  Loader2,
  Save,
  ShieldCheck,
} from 'lucide-react';
import LotEmblem from '../emblems/LotEmblem';
import { resolveTeamLot } from '../../data/lotIdentities';
import {
  EXPLANATION_CRITERIA,
  QUESTION_COMPLEXITY_RUBRIC,
  SPACE_COMPLEXITY_TIERS,
  TIME_COMPLEXITY_TIERS,
  calculateTeamEvaluationTotals,
  createEmptyEvaluationState,
  validateTeamEvaluationForFinal,
} from '../../utils/judgeScoring';

function hydrateEvaluation(existing) {
  const base = createEmptyEvaluationState();
  if (!existing) return base;

  const qEvals = { ...base.questionEvaluations };
  for (const rubric of QUESTION_COMPLEXITY_RUBRIC) {
    const prev = existing.questionEvaluations?.[rubric.questionId];
    if (prev && typeof prev === 'object') {
      qEvals[rubric.questionId] = {
        timeTier: prev.timeTier || '',
        spaceTier: prev.spaceTier || '',
      };
    }
  }

  const prevExp = existing.explanation || {};
  return {
    questionEvaluations: qEvals,
    explanation: {
      approach:
        prevExp.approach !== undefined && prevExp.approach !== null
          ? String(prevExp.approach)
          : '',
      complexity:
        prevExp.complexity !== undefined && prevExp.complexity !== null
          ? String(prevExp.complexity)
          : '',
      edgeCases:
        prevExp.edgeCases !== undefined && prevExp.edgeCases !== null
          ? String(prevExp.edgeCases)
          : '',
    },
  };
}

function getSubmissionStatusPill(statusKey) {
  if (statusKey === 'submitted_accepted') {
    return 'bg-[#35C98B]/15 text-[#35C98B] border-[#35C98B]/30';
  }
  if (statusKey === 'submitted_failed') {
    return 'bg-orange-400/15 text-orange-300 border-orange-400/30';
  }
  if (statusKey === 'draft_not_submitted') {
    return 'bg-amber-400/15 text-amber-300 border-amber-400/30';
  }
  return 'bg-white/[0.05] text-zinc-400 border-white/10';
}

export default function JudgeTeamScoringSheet({
  team,
  teams = [],
  onSwitchTeam,
  progressData,
  existingEvaluation,
  judgeUser,
  isAdmin,
  allowJudgeScoreEdit,
  isWinnersFinalized,
  onBack,
  onSaveEvaluation,
}) {
  const [expandedQIds, setExpandedQIds] = useState({
    q1: true,
  });
  const [evaluation, setEvaluation] = useState(() =>
    hydrateEvaluation(existingEvaluation)
  );
  const [copiedQId, setCopiedQId] = useState(null);
  const [savingMode, setSavingMode] = useState(null);
  const [confirmFinalOpen, setConfirmFinalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusBanner, setStatusBanner] = useState('');

  useEffect(() => {
    setEvaluation(hydrateEvaluation(existingEvaluation));
    setErrorMsg('');
    setStatusBanner('');
    setConfirmFinalOpen(false);
  }, [team?.teamId, existingEvaluation]);

  const progressByQ = progressData?.progressByQ || {};
  const totals = useMemo(
    () => calculateTeamEvaluationTotals(evaluation, progressByQ),
    [evaluation, progressByQ]
  );

  const completeness = useMemo(
    () => validateTeamEvaluationForFinal(evaluation),
    [evaluation]
  );

  const scoringStatus = existingEvaluation?.scoringStatus || 'not_started';
  const lockedByWinners = Boolean(isWinnersFinalized);
  const lockedByConfig =
    scoringStatus === 'completed' && !isAdmin && !allowJudgeScoreEdit;
  const isReadOnly = lockedByWinners || lockedByConfig;

  const otherJudgeWarning =
    existingEvaluation?.lastEditedByUid &&
    judgeUser?.uid &&
    existingEvaluation.lastEditedByUid !== judgeUser.uid
      ? `Note: ${existingEvaluation.lastEditedByName || 'Another judge'} previously ${
          scoringStatus === 'completed' ? 'finalized' : 'saved a draft for'
        } this team. Saving will update that evaluation.`
      : '';

  const toggleQuestionCard = (qId) => {
    setExpandedQIds((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const expandAll = () => {
    const next = {};
    for (const r of QUESTION_COMPLEXITY_RUBRIC) next[r.questionId] = true;
    setExpandedQIds(next);
  };

  const collapseAll = () => {
    setExpandedQIds({});
  };

  const updateQuestionField = (questionId, field, value) => {
    if (isReadOnly) return;
    setErrorMsg('');
    setStatusBanner('');
    setEvaluation((prev) => ({
      ...prev,
      questionEvaluations: {
        ...prev.questionEvaluations,
        [questionId]: {
          ...prev.questionEvaluations[questionId],
          [field]: value,
        },
      },
    }));
  };

  const updateExplanationField = (field, value) => {
    if (isReadOnly) return;
    setErrorMsg('');
    setStatusBanner('');
    setEvaluation((prev) => ({
      ...prev,
      explanation: {
        ...prev.explanation,
        [field]: value,
      },
    }));
  };

  const handleCopyCode = async (qId, code) => {
    try {
      await navigator.clipboard.writeText(code || '');
      setCopiedQId(qId);
      setTimeout(() => setCopiedQId(null), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSaveDraft = async () => {
    if (isReadOnly || savingMode) return;
    setSavingMode('draft');
    setErrorMsg('');
    setStatusBanner('');
    try {
      await onSaveEvaluation({
        team,
        evaluation,
        questionProgressByQ: progressByQ,
        mode: 'draft',
      });
      setStatusBanner('Draft saved to Firebase. You can resume anytime.');
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to save draft.');
    } finally {
      setSavingMode(null);
    }
  };

  const handleRequestFinalSubmit = () => {
    if (isReadOnly || savingMode) return;
    if (!completeness.valid) {
      setErrorMsg(completeness.error);
      return;
    }
    setErrorMsg('');
    setConfirmFinalOpen(true);
  };

  const handleConfirmFinalSubmit = async () => {
    if (isReadOnly || savingMode) return;
    setSavingMode('final');
    setErrorMsg('');
    setStatusBanner('');
    try {
      await onSaveEvaluation({
        team,
        evaluation,
        questionProgressByQ: progressByQ,
        mode: 'final',
      });
      setConfirmFinalOpen(false);
      setStatusBanner('Final score submitted and saved.');
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to submit final score.');
    } finally {
      setSavingMode(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Team Header */}
      <div className="rounded-2xl bg-[#0B0E14] border border-white/[0.08] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="shrink-0 p-2 rounded-xl bg-[#050608] border border-white/10 text-zinc-300 hover:text-white hover:border-orange-400/50 transition-colors cursor-pointer"
            title="Back to teams"
            aria-label="Back to teams"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <LotEmblem
            lot={resolveTeamLot(team)}
            size={40}
            className="shrink-0"
          />

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-extrabold text-[#F8F9FA] truncate">
                {team.teamName}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  scoringStatus === 'completed'
                    ? 'bg-[#35C98B]/15 text-[#35C98B] border-[#35C98B]/30'
                    : scoringStatus === 'in_progress'
                      ? 'bg-orange-400/15 text-orange-300 border-orange-400/30'
                      : 'bg-white/[0.05] text-zinc-400 border-white/10'
                }`}
              >
                {scoringStatus === 'completed'
                  ? 'Finalized Score'
                  : scoringStatus === 'in_progress'
                    ? 'Draft Saved'
                    : 'Not Started'}
              </span>
              {progressData?.timeExpired && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/30">
                  <Clock className="w-3 h-3" />
                  Time Expired
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 truncate mt-0.5">
              {team.college || 'College not specified'} ·{' '}
              {progressData?.acceptedCount ?? 0}/5 questions accepted
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-center">
          {teams.length > 1 && onSwitchTeam && (
            <select
              aria-label="Switch team"
              value={team.teamId}
              onChange={(e) => onSwitchTeam(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#050608] border border-white/10 text-xs font-semibold text-[#F8F9FA] focus:outline-none focus:border-orange-400/60 cursor-pointer max-w-[180px]"
            >
              {teams.map((t) => (
                <option key={t.teamId} value={t.teamId}>
                  {t.teamName}
                </option>
              ))}
            </select>
          )}
          <div className="text-right">
            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Final Score
            </div>
            <div className="text-xl font-black font-mono text-orange-300">
              {totals.finalScore}{' '}
              <span className="text-xs text-zinc-500">/ 100</span>
            </div>
          </div>
        </div>
      </div>

      {/* Notices */}
      {isReadOnly && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-4 py-3 text-xs sm:text-sm text-amber-200 flex items-center gap-2.5">
          <Lock className="w-4 h-4 shrink-0 text-amber-300" />
          <span>
            {lockedByWinners
              ? 'Official winners have been confirmed. All scores are now locked and read-only.'
              : 'Editing finalized scores is disabled by the administrator.'}
          </span>
        </div>
      )}

      {otherJudgeWarning && !isReadOnly && (
        <div className="rounded-xl bg-orange-500/10 border border-orange-400/30 px-4 py-3 text-xs sm:text-sm text-orange-200 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 text-orange-300" />
          <span>{otherJudgeWarning}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-[#EF6464]/10 border border-[#EF6464]/35 px-4 py-3 text-xs sm:text-sm text-[#EF6464] flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusBanner && (
        <div className="rounded-xl bg-[#35C98B]/10 border border-[#35C98B]/35 px-4 py-3 text-xs sm:text-sm text-[#35C98B] flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {/* Question Cards Controls */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
          Five Question Evaluations
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={expandAll}
            className="text-xs font-semibold text-zinc-400 hover:text-orange-300 cursor-pointer"
          >
            Expand all
          </button>
          <span className="text-zinc-600">·</span>
          <button
            type="button"
            onClick={collapseAll}
            className="text-xs font-semibold text-zinc-400 hover:text-orange-300 cursor-pointer"
          >
            Collapse all
          </button>
        </div>
      </div>

      {/* Collapsible Question Cards (Q1 - Q5) */}
      <div className="space-y-3">
        {QUESTION_COMPLEXITY_RUBRIC.map((rubric) => {
          const qId = rubric.questionId;
          const isOpen = Boolean(expandedQIds[qId]);
          const qProg = progressByQ[qId] || {};
          const qEval = evaluation.questionEvaluations[qId] || {};
          const qTotal = totals.perQuestion[qId] || {};
          const qEvaluated = qTotal.timeEvaluated && qTotal.spaceEvaluated;

          return (
            <div
              key={qId}
              className="rounded-2xl bg-[#0B0E14] border border-white/[0.08] overflow-hidden"
            >
              {/* Collapsible Card Header */}
              <button
                type="button"
                onClick={() => toggleQuestionCard(qId)}
                aria-expanded={isOpen}
                className="w-full px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-orange-500/15 border border-orange-400/30 text-orange-300 font-mono text-xs font-extrabold flex items-center justify-center shrink-0">
                    Q{rubric.number}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#F8F9FA] truncate">
                      {rubric.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getSubmissionStatusPill(
                          qProg.submissionStatusKey
                        )}`}
                      >
                        {qProg.submissionStatusLabel || 'Not Attempted'}
                      </span>
                      <span className="text-[11px] font-mono text-zinc-400">
                        Tests: {qTotal.passedCases ?? 0}/
                        {qTotal.totalCases ?? 25} ({qTotal.testMarks ?? 0}/10)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {!qEvaluated && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-400/30 text-[10px] font-bold text-amber-300">
                      Incomplete
                    </span>
                  )}
                  <span className="font-mono text-sm font-extrabold text-orange-300">
                    {qTotal.questionTotal ?? 0} / 16
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-zinc-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-zinc-400" />
                  )}
                </div>
              </button>

              {/* Collapsible Body — Essential Fields Only */}
              {isOpen && (
                <div className="px-4 pb-4 pt-2 border-t border-white/[0.06] space-y-4">
                  {/* Verified Test Cases (Read-Only) */}
                  <div className="rounded-xl bg-[#050608] border border-white/[0.08] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <Lock className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                      <span>
                        Passed Test Cases:{' '}
                        <strong className="font-mono text-[#F8F9FA]">
                          {qTotal.passedCases ?? 0} / {qTotal.totalCases ?? 25}
                        </strong>
                      </span>
                    </div>
                    <div className="text-xs font-mono font-extrabold text-[#35C98B]">
                      Test-Case Marks: {qTotal.testMarks ?? 0} / 10
                    </div>
                  </div>

                  {/* Participant's Code (Read-Only) */}
                  <div className="rounded-xl bg-[#050608] border border-white/[0.08] overflow-hidden">
                    <div className="px-3.5 py-2 border-b border-white/[0.08] flex items-center justify-between bg-[#090C10]">
                      <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
                        <Code2 className="w-4 h-4 text-orange-400" />
                        <span>Participant Code (Read-Only)</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(qId, qProg.code)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-[11px] font-semibold text-zinc-300 cursor-pointer"
                      >
                        {copiedQId === qId ? (
                          <>
                            <Check className="w-3 h-3 text-[#35C98B]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-3.5 text-xs font-mono text-zinc-200 overflow-x-auto max-h-60 overflow-y-auto leading-relaxed">
                      <code>{qProg.code || '# No code written'}</code>
                    </pre>
                  </div>

                  {/* Time & Space Complexity Selection Only */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                    {/* Time Complexity (4 marks) */}
                    <div className="rounded-xl bg-[#050608] border border-white/[0.08] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-[#F8F9FA]">
                            Time Complexity
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            Optimal: {rubric.optimalTime}
                          </div>
                        </div>
                        <span className="font-mono text-sm font-extrabold text-orange-300">
                          {qTotal.timeEvaluated
                            ? `${qTotal.timeMarks} / 4`
                            : '— / 4'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {TIME_COMPLEXITY_TIERS.map((tier) => {
                          const selected = qEval.timeTier === tier.id;
                          return (
                            <button
                              key={tier.id}
                              type="button"
                              disabled={isReadOnly}
                              onClick={() =>
                                updateQuestionField(qId, 'timeTier', tier.id)
                              }
                              className={`p-2 rounded-lg border text-left transition-all cursor-pointer disabled:opacity-60 ${
                                selected
                                  ? 'bg-orange-500/15 border-orange-400 text-[#F8F9FA]'
                                  : 'bg-[#0B0E14] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-bold">
                                  {tier.label}
                                </span>
                                <span className="font-mono text-xs font-extrabold text-orange-300">
                                  {tier.marks}m
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Space Complexity (2 marks) */}
                    <div className="rounded-xl bg-[#050608] border border-white/[0.08] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-[#F8F9FA]">
                            Space Complexity
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            Optimal: {rubric.optimalSpace}
                          </div>
                        </div>
                        <span className="font-mono text-sm font-extrabold text-orange-300">
                          {qTotal.spaceEvaluated
                            ? `${qTotal.spaceMarks} / 2`
                            : '— / 2'}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {SPACE_COMPLEXITY_TIERS.map((tier) => {
                          const selected = qEval.spaceTier === tier.id;
                          return (
                            <button
                              key={tier.id}
                              type="button"
                              disabled={isReadOnly}
                              onClick={() =>
                                updateQuestionField(qId, 'spaceTier', tier.id)
                              }
                              className={`p-2 rounded-lg border text-left transition-all cursor-pointer disabled:opacity-60 ${
                                selected
                                  ? 'bg-orange-500/15 border-orange-400 text-[#F8F9FA]'
                                  : 'bg-[#0B0E14] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-bold">
                                  {tier.label}
                                </span>
                                <span className="font-mono text-xs font-extrabold text-orange-300">
                                  {tier.marks}m
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Overall Participant Explanation (20 Marks — 3 Numeric Controls Only) */}
      <div className="rounded-2xl bg-[#0B0E14] border border-white/[0.08] p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#F8F9FA]">
              Overall Participant Explanation
            </h2>
            <p className="text-xs text-zinc-400">
              Three numerical criteria (20 marks total).
            </p>
          </div>
          <span className="font-mono text-base font-extrabold text-orange-300">
            {totals.explanationTotal} / 20
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {EXPLANATION_CRITERIA.map((crit) => (
            <div
              key={crit.key}
              className="rounded-xl bg-[#050608] border border-white/[0.08] p-3.5 space-y-2"
            >
              <label
                htmlFor={`exp-${crit.key}`}
                className="block text-xs font-semibold text-zinc-200 leading-snug"
              >
                {crit.label}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id={`exp-${crit.key}`}
                  type="number"
                  min={0}
                  max={crit.maxMarks}
                  step="0.5"
                  disabled={isReadOnly}
                  value={evaluation.explanation[crit.key] ?? ''}
                  onChange={(e) =>
                    updateExplanationField(crit.key, e.target.value)
                  }
                  placeholder={`0 - ${crit.maxMarks}`}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/[0.08] text-sm font-mono font-bold text-[#F8F9FA] focus:outline-none focus:border-orange-400/60 disabled:opacity-60"
                />
                <span className="text-xs font-mono text-zinc-500 shrink-0">
                  / {crit.maxMarks}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Score Summary + Draft / Finalize Actions */}
      <div className="rounded-2xl bg-[#0B0E14] border border-orange-400/25 p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Test Cases', val: totals.testCaseTotal, max: 50 },
            { label: 'Time Complexity', val: totals.timeComplexityTotal, max: 20 },
            { label: 'Space Complexity', val: totals.spaceComplexityTotal, max: 10 },
            { label: 'Explanation', val: totals.explanationTotal, max: 20 },
            {
              label: 'FINAL SCORE',
              val: totals.finalScore,
              max: 100,
              highlight: true,
            },
          ].map((box) => (
            <div
              key={box.label}
              className={`rounded-xl border p-3 ${
                box.highlight
                  ? 'bg-orange-500/15 border-orange-400/50 col-span-2 sm:col-span-1'
                  : 'bg-[#050608] border-white/[0.08]'
              }`}
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                {box.label}
              </div>
              <div
                className={`text-lg sm:text-xl font-black font-mono mt-0.5 ${
                  box.highlight ? 'text-orange-300' : 'text-[#F8F9FA]'
                }`}
              >
                {box.val}{' '}
                <span className="text-xs font-normal text-zinc-500">
                  / {box.max}
                </span>
              </div>
            </div>
          ))}
        </div>

        {!completeness.valid && !isReadOnly && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 px-3.5 py-2 text-xs text-amber-200 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-300" />
            <span>Incomplete scoring: {completeness.error}</span>
          </div>
        )}

        {!isReadOnly && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              disabled={Boolean(savingMode)}
              onClick={handleSaveDraft}
              className="px-5 py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs sm:text-sm font-bold text-[#F8F9FA] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {savingMode === 'draft' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Save Draft</span>
            </button>

            <button
              type="button"
              disabled={Boolean(savingMode)}
              onClick={handleRequestFinalSubmit}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-[#050608] text-xs sm:text-sm font-extrabold hover:brightness-110 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {scoringStatus === 'completed'
                  ? 'Update Final Score'
                  : 'Submit Final Score'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      {confirmFinalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm final score submission"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0B0E14] border border-white/15 p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-extrabold text-[#F8F9FA]">
              Confirm Final Score Submission
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              You are submitting a finalized score of{' '}
              <strong className="text-orange-300 font-mono">
                {totals.finalScore} / 100
              </strong>{' '}
              for <strong className="text-white">{team.teamName}</strong>.
            </p>
            <div className="rounded-xl bg-[#050608] border border-white/[0.08] p-3 grid grid-cols-2 gap-2 text-xs">
              <div>Test Cases: {totals.testCaseTotal} / 50</div>
              <div>Time: {totals.timeComplexityTotal} / 20</div>
              <div>Space: {totals.spaceComplexityTotal} / 10</div>
              <div>Explanation: {totals.explanationTotal} / 20</div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={savingMode === 'final'}
                onClick={() => setConfirmFinalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-white/[0.06] text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingMode === 'final'}
                onClick={handleConfirmFinalSubmit}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-[#050608] text-xs font-extrabold flex items-center gap-2 cursor-pointer"
              >
                {savingMode === 'final' && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>Confirm &amp; Save Final Score</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
