import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Clock,
  Lock,
  Loader2,
  Maximize2,
  Save,
  ShieldCheck,
  X,
} from 'lucide-react';
import LotEmblem from '../emblems/LotEmblem';
import { resolveTeamLot } from '../../data/lotIdentities';
import {
  EXPLANATION_MAX_MARKS,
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
  let overallStr = '';
  if (
    prevExp.overall !== undefined &&
    prevExp.overall !== null &&
    String(prevExp.overall).trim() !== ''
  ) {
    overallStr = String(prevExp.overall);
  } else if (
    prevExp.approach !== undefined ||
    prevExp.complexity !== undefined ||
    prevExp.edgeCases !== undefined
  ) {
    const sum =
      (Number(prevExp.approach) || 0) +
      (Number(prevExp.complexity) || 0) +
      (Number(prevExp.edgeCases) || 0);
    overallStr = String(
      Math.min(EXPLANATION_MAX_MARKS, Math.max(0, Math.round(sum * 100) / 100))
    );
  }

  return {
    questionEvaluations: qEvals,
    explanation: {
      overall: overallStr,
    },
  };
}

function getSubmissionStatusPill(statusKey) {
  if (statusKey === 'submitted_accepted') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (statusKey === 'submitted_failed') {
    return 'bg-orange-50 text-orange-700 border-orange-200';
  }
  if (statusKey === 'draft_not_submitted') {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  return 'bg-slate-100 text-slate-600 border-slate-200';
}

function QuestionEvaluationBody({
  rubric,
  qProg,
  qEval,
  qTotal,
  isReadOnly,
  copiedQId,
  onCopyCode,
  onOpenFullCode,
  onUpdateQuestionField,
  compactMobile = false,
}) {
  const qId = rubric.questionId;

  return (
    <div className="space-y-3">
      {/* Verified Test Cases (Read-Only) */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 text-slate-600 min-w-0">
          <Lock className="w-3.5 h-3.5 text-orange-600 shrink-0" />
          <span className="truncate">
            Passed:{' '}
            <strong className="font-mono text-slate-900">
              {qTotal.passedCases ?? 0}/{qTotal.totalCases ?? 25}
            </strong>
          </span>
        </div>
        <div className="font-mono font-extrabold text-emerald-700 shrink-0">
          {qTotal.testMarks ?? 0} / 10 marks
        </div>
      </div>

      {/* Compact Participant Code Preview + Full-Screen Expand */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 overflow-hidden min-w-0">
        <div className="px-3 py-1.5 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-100/80">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 min-w-0">
            <Code2 className="w-3.5 h-3.5 text-orange-600 shrink-0" />
            <span className="truncate">Code (Read-Only)</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onCopyCode(qId, qProg.code)}
              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
            >
              {copiedQId === qId ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenFullCode(qId)}
              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-orange-400 hover:text-orange-700 text-[11px] font-semibold text-slate-700 cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Full Code</span>
            </button>
          </div>
        </div>
        <pre
          className={`p-3 text-[11.5px] sm:text-xs font-mono text-slate-800 overflow-x-auto overflow-y-auto leading-relaxed bg-white ${
            compactMobile ? 'max-h-36' : 'max-h-56'
          }`}
        >
          <code>{qProg.code || '# No code written'}</code>
        </pre>
      </div>

      {/* Time & Space Complexity Selection */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Time Complexity (4 marks) */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900">
                Time Complexity
              </div>
              <div className="text-[11px] text-slate-500">
                Optimal: {rubric.optimalTime}
              </div>
            </div>
            <span className="font-mono text-xs sm:text-sm font-extrabold text-orange-600 shrink-0">
              {qTotal.timeEvaluated ? `${qTotal.timeMarks} / 4` : '— / 4'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
            {TIME_COMPLEXITY_TIERS.map((tier) => {
              const selected = qEval.timeTier === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  disabled={isReadOnly}
                  onClick={() =>
                    onUpdateQuestionField(qId, 'timeTier', tier.id)
                  }
                  className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-60 flex items-center justify-between gap-1.5 ${
                    selected
                      ? 'bg-orange-600 border-orange-600 text-white shadow-2xs'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="text-[11px] sm:text-xs font-bold leading-tight">
                    {tier.label}
                  </span>
                  <span
                    className={`font-mono text-[11px] sm:text-xs font-extrabold shrink-0 ${
                      selected ? 'text-orange-100' : 'text-orange-600'
                    }`}
                  >
                    {tier.marks}m
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Space Complexity (2 marks) */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900">
                Space Complexity
              </div>
              <div className="text-[11px] text-slate-500">
                Optimal: {rubric.optimalSpace}
              </div>
            </div>
            <span className="font-mono text-xs sm:text-sm font-extrabold text-orange-600 shrink-0">
              {qTotal.spaceEvaluated ? `${qTotal.spaceMarks} / 2` : '— / 2'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {SPACE_COMPLEXITY_TIERS.map((tier) => {
              const selected = qEval.spaceTier === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  disabled={isReadOnly}
                  onClick={() =>
                    onUpdateQuestionField(qId, 'spaceTier', tier.id)
                  }
                  className={`min-h-[44px] px-2 py-2 rounded-xl border text-center sm:text-left transition-all cursor-pointer disabled:opacity-60 flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-0.5 sm:gap-1 ${
                    selected
                      ? 'bg-orange-600 border-orange-600 text-white shadow-2xs'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="text-[11px] sm:text-xs font-bold leading-tight truncate max-w-full">
                    {tier.label}
                  </span>
                  <span
                    className={`font-mono text-[11px] sm:text-xs font-extrabold shrink-0 ${
                      selected ? 'text-orange-100' : 'text-orange-600'
                    }`}
                  >
                    {tier.marks}m
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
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
  const [activeMobileIdx, setActiveMobileIdx] = useState(0);
  const [expandedQIds, setExpandedQIds] = useState({ q1: true });
  const [evaluation, setEvaluation] = useState(() =>
    hydrateEvaluation(existingEvaluation)
  );
  const [copiedQId, setCopiedQId] = useState(null);
  const [fullCodeModalQId, setFullCodeModalQId] = useState(null);
  const [savingMode, setSavingMode] = useState(null);
  const [confirmFinalOpen, setConfirmFinalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusBanner, setStatusBanner] = useState('');

  const copyTimerRef = useRef(null);
  const explanationSectionRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setEvaluation(hydrateEvaluation(existingEvaluation));
    setActiveMobileIdx(0);
    setFullCodeModalQId(null);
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

  const evaluatedQuestionCount = useMemo(
    () =>
      QUESTION_COMPLEXITY_RUBRIC.filter((r) => {
        const qt = totals.perQuestion[r.questionId];
        return qt?.timeEvaluated && qt?.spaceEvaluated;
      }).length,
    [totals.perQuestion]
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
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedQId(null), 1500);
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

  const activeRubric =
    QUESTION_COMPLEXITY_RUBRIC[activeMobileIdx] || QUESTION_COMPLEXITY_RUBRIC[0];
  const activeQId = activeRubric.questionId;
  const activeQProg = progressByQ[activeQId] || {};
  const activeQEval = evaluation.questionEvaluations[activeQId] || {};
  const activeQTotal = totals.perQuestion[activeQId] || {};

  const fullCodeRubric = fullCodeModalQId
    ? QUESTION_COMPLEXITY_RUBRIC.find((r) => r.questionId === fullCodeModalQId)
    : null;
  const fullCodeProg = fullCodeModalQId ? progressByQ[fullCodeModalQId] || {} : null;

  return (
    <div className="space-y-3 sm:space-y-4 pb-24 lg:pb-6">
      {/* Compact Team Header */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="shrink-0 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 hover:border-orange-400 transition-colors cursor-pointer"
            title="Back to teams"
            aria-label="Back to teams"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <LotEmblem
            lot={resolveTeamLot(team)}
            size={36}
            className="shrink-0"
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-xl font-extrabold text-slate-900 truncate">
                {team.teamName}
              </h1>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold border ${
                  scoringStatus === 'completed'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : scoringStatus === 'in_progress'
                      ? 'bg-orange-50 text-orange-700 border-orange-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {scoringStatus === 'completed'
                  ? 'Finalized'
                  : scoringStatus === 'in_progress'
                    ? 'Draft'
                    : 'Not Started'}
              </span>
              {progressData?.timeExpired && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  <Clock className="w-3 h-3" />
                  Expired
                </span>
              )}
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 truncate mt-0.5">
              {team.college || 'College not specified'} ·{' '}
              {progressData?.acceptedCount ?? 0}/5 accepted
            </p>
          </div>
        </div>

        <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
          {teams.length > 1 && onSwitchTeam && (
            <select
              aria-label="Switch team"
              value={team.teamId}
              onChange={(e) => onSwitchTeam(e.target.value)}
              className="min-h-[44px] flex-1 sm:flex-none px-3 py-2 rounded-xl bg-white border border-slate-200 text-base sm:text-xs font-semibold text-slate-900 focus:outline-none focus:border-orange-500 cursor-pointer sm:max-w-[200px]"
            >
              {teams.map((t) => (
                <option key={t.teamId} value={t.teamId}>
                  {t.teamName}
                </option>
              ))}
            </select>
          )}
          <div className="text-right shrink-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Total Score
            </div>
            <div className="text-lg sm:text-xl font-black font-mono text-orange-600 leading-tight">
              {totals.finalScore}{' '}
              <span className="text-xs text-slate-400">/ 100</span>
            </div>
          </div>
        </div>
      </div>

      {/* Notices */}
      {isReadOnly && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs sm:text-sm text-amber-800 flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            {lockedByWinners
              ? 'Official winners confirmed. Scores are locked and read-only.'
              : 'Editing finalized scores is disabled by the administrator.'}
          </span>
        </div>
      )}

      {otherJudgeWarning && !isReadOnly && (
        <div className="rounded-xl bg-orange-50 border border-orange-200 px-3.5 py-2.5 text-xs sm:text-sm text-orange-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-orange-600" />
          <span>{otherJudgeWarning}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs sm:text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusBanner && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MOBILE ONE-QUESTION-AT-A-TIME EVALUATOR (< 1024px)                    */}
      {/* ===================================================================== */}
      <div className="lg:hidden space-y-3">
        {/* 5-Question Stepper Bar */}
        <div
          role="tablist"
          aria-label="Select question to evaluate"
          className="grid grid-cols-5 gap-1.5"
        >
          {QUESTION_COMPLEXITY_RUBRIC.map((rubric, idx) => {
            const qt = totals.perQuestion[rubric.questionId] || {};
            const done = Boolean(qt.timeEvaluated && qt.spaceEvaluated);
            const active = idx === activeMobileIdx;
            return (
              <button
                key={rubric.questionId}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveMobileIdx(idx)}
                className={`min-h-[44px] rounded-xl border px-1.5 py-1.5 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-orange-600 border-orange-600 text-white shadow-2xs'
                    : done
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <div className="flex items-center gap-1 text-xs font-extrabold">
                  <span>Q{rubric.number}</span>
                  {done && !active && (
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  )}
                  {!done && !active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  )}
                </div>
                <span
                  className={`font-mono text-[10px] font-bold ${
                    active ? 'text-orange-100' : 'text-slate-500'
                  }`}
                >
                  {qt.questionTotal ?? 0}/16
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Question Card (Full Title, Never Clipped) */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-3.5 space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-[11px] font-bold text-orange-700">
                Question {activeRubric.number} of 5
              </span>
              <span className="font-mono text-sm font-extrabold text-orange-600">
                {activeQTotal.questionTotal ?? 0} / 16
              </span>
            </div>

            <h2 className="text-base font-extrabold text-slate-900 leading-snug">
              {activeRubric.title}
            </h2>

            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getSubmissionStatusPill(
                  activeQProg.submissionStatusKey
                )}`}
              >
                {activeQProg.submissionStatusLabel || 'Not Attempted'}
              </span>
              {!(activeQTotal.timeEvaluated && activeQTotal.spaceEvaluated) && (
                <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-700">
                  Needs Complexity Score
                </span>
              )}
            </div>
          </div>

          <QuestionEvaluationBody
            rubric={activeRubric}
            qProg={activeQProg}
            qEval={activeQEval}
            qTotal={activeQTotal}
            isReadOnly={isReadOnly}
            copiedQId={copiedQId}
            onCopyCode={handleCopyCode}
            onOpenFullCode={setFullCodeModalQId}
            onUpdateQuestionField={updateQuestionField}
            compactMobile
          />

          {/* Previous / Next Question Navigation */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={activeMobileIdx === 0}
              onClick={() => setActiveMobileIdx((i) => Math.max(0, i - 1))}
              className="min-h-[44px] flex-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            <span className="text-[11px] font-mono font-bold text-slate-500 px-1 shrink-0">
              {activeMobileIdx + 1} / 5
            </span>

            {activeMobileIdx < QUESTION_COMPLEXITY_RUBRIC.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setActiveMobileIdx((i) =>
                    Math.min(QUESTION_COMPLEXITY_RUBRIC.length - 1, i + 1)
                  )
                }
                className="min-h-[44px] flex-1 px-3 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-xs font-bold text-orange-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Next Question</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  explanationSectionRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                  })
                }
                className="min-h-[44px] flex-1 px-3 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-xs font-bold text-orange-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Explanation</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* DESKTOP QUESTION CARDS (>= 1024px)                                    */}
      {/* ===================================================================== */}
      <div className="hidden lg:block space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Five Question Evaluations ({evaluatedQuestionCount}/5 evaluated)
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={expandAll}
              className="text-xs font-semibold text-slate-600 hover:text-orange-600 cursor-pointer"
            >
              Expand all
            </button>
            <span className="text-slate-300">·</span>
            <button
              type="button"
              onClick={collapseAll}
              className="text-xs font-semibold text-slate-600 hover:text-orange-600 cursor-pointer"
            >
              Collapse all
            </button>
          </div>
        </div>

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
              className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden"
            >
              <button
                type="button"
                onClick={() => toggleQuestionCard(qId)}
                aria-expanded={isOpen}
                className="w-full min-h-[56px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-orange-50 border border-orange-200 text-orange-700 font-mono text-xs font-extrabold flex items-center justify-center shrink-0">
                    Q{rubric.number}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900">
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
                      <span className="text-[11px] font-mono text-slate-500">
                        Tests: {qTotal.passedCases ?? 0}/
                        {qTotal.totalCases ?? 25} ({qTotal.testMarks ?? 0}/10)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {!qEvaluated && (
                    <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-700">
                      Incomplete
                    </span>
                  )}
                  <span className="font-mono text-sm font-extrabold text-orange-600">
                    {qTotal.questionTotal ?? 0} / 16
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </div>
              </button>

              {isOpen && (
                <div className="px-4 pb-4 pt-3 border-t border-slate-200">
                  <QuestionEvaluationBody
                    rubric={rubric}
                    qProg={qProg}
                    qEval={qEval}
                    qTotal={qTotal}
                    isReadOnly={isReadOnly}
                    copiedQId={copiedQId}
                    onCopyCode={handleCopyCode}
                    onOpenFullCode={setFullCodeModalQId}
                    onUpdateQuestionField={updateQuestionField}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Overall Participant Explanation (20 Marks — Single Numeric Input) */}
      <div
        ref={explanationSectionRef}
        className="rounded-2xl bg-white border border-slate-200 shadow-xs p-3.5 sm:p-5 space-y-3"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Overall Participant Explanation
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500">
              Award explanation marks directly out of {EXPLANATION_MAX_MARKS}.
            </p>
          </div>
          <span className="font-mono text-sm sm:text-base font-extrabold text-orange-600 shrink-0">
            {totals.explanationTotal} / {EXPLANATION_MAX_MARKS}
          </span>
        </div>

        <div className="flex items-center gap-2.5 max-w-md">
          <input
            id="exp-overall"
            aria-label="Overall Participant Explanation Marks"
            type="number"
            inputMode="decimal"
            min={0}
            max={EXPLANATION_MAX_MARKS}
            step="0.5"
            disabled={isReadOnly}
            value={evaluation.explanation.overall ?? ''}
            onChange={(e) =>
              updateExplanationField('overall', e.target.value)
            }
            onWheel={(e) => e.currentTarget.blur()}
            placeholder={`Enter 0 – ${EXPLANATION_MAX_MARKS}`}
            className="w-full min-h-[48px] scroll-mb-36 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-base sm:text-sm font-mono font-bold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-orange-500 disabled:opacity-60 disabled:bg-slate-100"
          />
          <span className="text-xs font-mono font-semibold text-slate-500 shrink-0">
            / {EXPLANATION_MAX_MARKS}
          </span>
        </div>
        {evaluation.explanation.overall !== '' &&
          (Number(evaluation.explanation.overall) < 0 ||
            Number(evaluation.explanation.overall) > EXPLANATION_MAX_MARKS ||
            !Number.isFinite(Number(evaluation.explanation.overall))) && (
            <p className="text-xs font-medium text-red-600">
              Enter a valid score between 0 and {EXPLANATION_MAX_MARKS}.
            </p>
          )}
      </div>

      {/* Compact Overall Score Summary */}
      <div className="rounded-2xl bg-white border border-orange-200 shadow-xs p-3.5 sm:p-5 space-y-3">
        <div className="grid grid-cols-4 gap-1.5 sm:gap-3">
          {[
            { label: 'Tests', val: totals.testCaseTotal, max: 50 },
            { label: 'Time', val: totals.timeComplexityTotal, max: 20 },
            { label: 'Space', val: totals.spaceComplexityTotal, max: 10 },
            { label: 'Expl.', val: totals.explanationTotal, max: 20 },
          ].map((box) => (
            <div
              key={box.label}
              className="rounded-xl bg-slate-50 border border-slate-200 px-2 py-2 sm:p-3 text-center sm:text-left"
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {box.label}
              </div>
              <div className="text-xs sm:text-base font-black font-mono text-slate-900 mt-0.5">
                {box.val}
                <span className="text-[10px] font-normal text-slate-400">
                  /{box.max}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-orange-50 border border-orange-200 px-3.5 py-2.5 flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-orange-800">
            Final Score
          </span>
          <span className="font-mono text-xl font-black text-orange-700">
            {totals.finalScore}{' '}
            <span className="text-xs font-semibold text-orange-500">/ 100</span>
          </span>
        </div>

        {!completeness.valid && !isReadOnly && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] sm:text-xs text-amber-800 flex items-start gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
            <span>{completeness.error}</span>
          </div>
        )}

        {/* Desktop Inline Action Buttons */}
        {!isReadOnly && (
          <div className="hidden lg:flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              disabled={Boolean(savingMode)}
              onClick={handleSaveDraft}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-sm font-bold text-slate-800 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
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

      {/* Sticky Mobile Bottom Action Bar */}
      {!isReadOnly && (
        <div
          className="lg:hidden fixed inset-x-0 bottom-0 z-20 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2.5 shadow-lg"
          style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
        >
          <div className="max-w-6xl mx-auto flex items-center gap-2">
            <div className="hidden xs:flex flex-col shrink-0 pr-1">
              <span className="text-[10px] font-bold uppercase text-slate-500">
                {evaluatedQuestionCount}/5 Qs
              </span>
              <span className="font-mono text-xs font-black text-orange-600">
                {totals.finalScore}/100
              </span>
            </div>

            <button
              type="button"
              disabled={Boolean(savingMode)}
              onClick={handleSaveDraft}
              className="min-h-[46px] flex-1 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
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
              className="min-h-[48px] flex-[1.4] px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {scoringStatus === 'completed'
                  ? 'Update Final'
                  : 'Submit Final'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Full-Screen / Large Code Viewer Modal */}
      {fullCodeModalQId && fullCodeRubric && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Full code for ${fullCodeRubric.title}`}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center sm:p-4"
        >
          <div className="w-full h-full sm:h-auto sm:max-h-[88vh] sm:max-w-3xl bg-white sm:rounded-2xl border border-slate-200 flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
                  Question {fullCodeRubric.number} · Read-Only
                </div>
                <div className="text-sm font-extrabold text-slate-900 truncate">
                  {fullCodeRubric.title}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyCode(fullCodeModalQId, fullCodeProg?.code)
                  }
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {copiedQId === fullCodeModalQId ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setFullCodeModalQId(null)}
                  aria-label="Close full code viewer"
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-auto p-4 bg-white">
              <pre className="text-xs sm:text-sm font-mono text-slate-800 leading-relaxed whitespace-pre">
                <code>{fullCodeProg?.code || '# No code written'}</code>
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmFinalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm final score submission"
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-extrabold text-slate-900">
              Confirm Final Score Submission
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              You are submitting a finalized score of{' '}
              <strong className="text-orange-600 font-mono">
                {totals.finalScore} / 100
              </strong>{' '}
              for <strong className="text-slate-900">{team.teamName}</strong>.
            </p>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 grid grid-cols-2 gap-2 text-xs text-slate-700">
              <div>Test Cases: {totals.testCaseTotal} / 50</div>
              <div>Time: {totals.timeComplexityTotal} / 20</div>
              <div>Space: {totals.spaceComplexityTotal} / 10</div>
              <div>Explanation: {totals.explanationTotal} / 20</div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={savingMode === 'final'}
                onClick={() => setConfirmFinalOpen(false)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs sm:text-sm font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingMode === 'final'}
                onClick={handleConfirmFinalSubmit}
                className="min-h-[48px] px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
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
