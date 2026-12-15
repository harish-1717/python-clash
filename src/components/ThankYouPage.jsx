import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import Editor from '@monaco-editor/react';
import {
  CheckCircle2,
  XCircle,
  ChevronDown,
  LogOut,
  History,
  AlertCircle,
  Loader2,
  Clock,
} from 'lucide-react';
import BrandLogos from './BrandLogos';
import OrangeArenaBackdrop from './OrangeArenaBackdrop';
import LotEmblem from './emblems/LotEmblem';
import { resolveTeamLot } from '../data/lotIdentities';
import { QUESTIONS } from '../data/questions';
import {
  fetchExistingCompetitionState,
  fetchTeamSubmissionAttempts,
} from '../firebase/sessionService';
import {
  COMPETITION_DURATION_MS,
  formatCountdown,
  formatIST,
  toMillisSafe,
} from '../utils/timeUtils';

function getSubmissionStatusLabel(qReport, attemptsForQ) {
  if (qReport.executionError && /timed out/i.test(qReport.executionError)) {
    return 'Timed out';
  }
  if (
    qReport.status === 'RUNTIME ERROR' &&
    (qReport.totalSubmissionAttempts || attemptsForQ.length) === 0
  ) {
    return 'Evaluation error';
  }
  if (
    (qReport.totalSubmissionAttempts || attemptsForQ.length) > 0 ||
    qReport.accepted
  ) {
    return 'Submitted';
  }
  return 'Not submitted';
}

function getEvaluationStatusLabel(qReport, submissionStatus) {
  if (submissionStatus === 'Not submitted') {
    return 'Evaluation incomplete';
  }
  if (qReport.status === 'NOT EXECUTED') {
    return 'Evaluation incomplete';
  }
  if (qReport.accepted || qReport.passedTestCases === qReport.totalTestCases) {
    return 'All test cases passed';
  }
  if ((qReport.passedTestCases || 0) > 0) {
    return 'Partially passed';
  }
  return 'No test cases passed';
}

export default function ThankYouPage({
  team,
  initialFinalReport,
  session,
  onLogout,
}) {
  const [finalReport, setFinalReport] = useState(initialFinalReport || null);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedQ, setExpandedQ] = useState(QUESTIONS[0].questionId);
  const prefersReduced = useReducedMotion();
  const teamLot = resolveTeamLot(team);

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.all([
      fetchExistingCompetitionState(team.teamId),
      fetchTeamSubmissionAttempts(team.teamId),
    ])
      .then(([state, fetchedAttempts]) => {
        if (!active) return;
        if (state.finalReport) {
          setFinalReport(state.finalReport);
        }
        setAttempts(fetchedAttempts);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [team.teamId]);

  const attemptsByQuestion = useMemo(() => {
    const map = {};
    for (const q of QUESTIONS) map[q.questionId] = [];
    for (const att of attempts) {
      if (!map[att.questionId]) map[att.questionId] = [];
      map[att.questionId].push(att);
    }
    return map;
  }, [attempts]);

  const questionRows = useMemo(() => {
    return QUESTIONS.map((q) => {
      const savedQ = finalReport?.questions?.find(
        (item) => item.questionId === q.questionId
      );
      const qAttempts = attemptsByQuestion[q.questionId] || [];
      const latestAttempt =
        qAttempts.length > 0 ? qAttempts[qAttempts.length - 1] : null;

      const totalCases = q.submissionTestCases.length;
      const passedCases = savedQ
        ? savedQ.passedTestCases ?? 0
        : latestAttempt?.passedTestCases ?? 0;

      const evaluatedCases = savedQ
        ? typeof savedQ.evaluatedTestCases === 'number'
          ? savedQ.evaluatedTestCases
          : savedQ.accepted
            ? totalCases
            : savedQ.failedTestCaseNumber
              ? Math.min(totalCases, passedCases + 1)
              : passedCases
        : latestAttempt
          ? latestAttempt.accepted
            ? totalCases
            : latestAttempt.failedTestCaseNumber
              ? Math.min(totalCases, passedCases + 1)
              : passedCases
          : 0;

      const failedCases = Math.max(0, evaluatedCases - passedCases);

      const merged = {
        questionId: q.questionId,
        number: q.number,
        questionTitle: savedQ?.questionTitle || q.title,
        status: savedQ?.status || latestAttempt?.status || 'NOT ATTEMPTED',
        accepted: Boolean(savedQ?.accepted || latestAttempt?.accepted),
        totalSubmissionAttempts:
          savedQ?.totalSubmissionAttempts || qAttempts.length,
        passedTestCases: passedCases,
        evaluatedTestCases: evaluatedCases,
        failedTestCases: failedCases,
        totalTestCases: totalCases,
        executionError:
          savedQ?.executionError || latestAttempt?.executionError || null,
        finalCode:
          savedQ?.finalCode ||
          latestAttempt?.submittedCode ||
          `${q.functionSignature}\n${q.starterBody}`,
        lastSubmittedAt:
          savedQ?.lastSubmittedAt ||
          latestAttempt?.submittedAt ||
          latestAttempt?.clientSubmittedAt ||
          null,
      };

      const submissionStatus = getSubmissionStatusLabel(merged, qAttempts);
      const evaluationStatus = getEvaluationStatusLabel(
        merged,
        submissionStatus
      );

      return {
        ...merged,
        submissionStatus,
        evaluationStatus,
        attempts: qAttempts,
      };
    });
  }, [finalReport, attemptsByQuestion]);

  const summary = useMemo(() => {
    const submittedCount = questionRows.filter(
      (r) => r.submissionStatus === 'Submitted'
    ).length;
    const allPassedCount = questionRows.filter((r) => r.accepted).length;
    const totalPassedCases = questionRows.reduce(
      (sum, r) => sum + r.passedTestCases,
      0
    );
    const totalEvaluatedCases = questionRows.reduce(
      (sum, r) => sum + r.evaluatedTestCases,
      0
    );

    const startMs =
      toMillisSafe(finalReport?.startedAt) ||
      session?.startedAtMs ||
      toMillisSafe(session?.startedAt);
    const endMs =
      toMillisSafe(finalReport?.finalizedAt) ||
      toMillisSafe(finalReport?.clientFinalizedAt) ||
      toMillisSafe(session?.finalizedAt) ||
      session?.deadlineAtMs;

    const elapsedMs =
      typeof finalReport?.elapsedTimeMs === 'number'
        ? finalReport.elapsedTimeMs
        : startMs && endMs
          ? Math.max(0, endMs - startMs)
          : 0;

    const completedEarly =
      finalReport?.finalizationReason === 'all_accepted' ||
      session?.status === 'accepted';
    const remainingMs = completedEarly
      ? Math.max(0, COMPETITION_DURATION_MS - elapsedMs)
      : 0;

    return {
      submittedCount,
      allPassedCount,
      totalPassedCases,
      totalEvaluatedCases,
      totalPossibleCases: QUESTIONS.length * 25,
      startTime: finalReport?.startedAt || session?.startedAt || null,
      endTime:
        finalReport?.finalizedAt ||
        finalReport?.clientFinalizedAt ||
        session?.finalizedAt ||
        null,
      elapsedLabel: formatCountdown(elapsedMs),
      remainingLabel: formatCountdown(remainingMs),
      completedEarly,
      reasonLabel: completedEarly
        ? 'All five questions submitted'
        : 'Competition time expired',
    };
  }, [finalReport, questionRows, session]);

  return (
    <div className="relative min-h-screen w-full bg-[#050608] text-[#F8F9FA] overflow-y-auto">
      <OrangeArenaBackdrop />

      {/* Top Navigation */}
      <header className="relative z-20 flex items-center justify-between px-6 sm:px-10 py-5 border-b border-white/[0.06]">
        <BrandLogos variant="dark" size="sm" />
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-[#8B95A5] hover:text-[#F8F9FA] hover:bg-white/[0.04] border border-white/[0.08] transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 py-10 space-y-10">
        {/* A. Championship Finale Hero */}
        <motion.section
          initial={{ opacity: 0, y: prefersReduced ? 0 : 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center text-center"
        >
          {/* GRAND Team Emblem with orbital spotlight */}
          <div className="relative flex items-center justify-center mb-5">
            <div
              className="absolute w-56 h-56 rounded-full pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,140,66,0.22) 0%, rgba(255,183,3,0.08) 48%, transparent 72%)',
              }}
            />
            {!prefersReduced && (
              <motion.svg
                viewBox="0 0 220 220"
                className="absolute w-48 h-48 pointer-events-none"
                animate={{ rotate: 360 }}
                transition={{ duration: 42, repeat: Infinity, ease: 'linear' }}
              >
                <circle
                  cx="110"
                  cy="110"
                  r="102"
                  fill="none"
                  stroke="url(#thankYouRing)"
                  strokeWidth="1"
                  strokeDasharray="6 8"
                  opacity="0.55"
                />
                <defs>
                  <linearGradient id="thankYouRing" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FB923C" />
                    <stop offset="50%" stopColor="#FFB703" />
                    <stop offset="100%" stopColor="#F97316" />
                  </linearGradient>
                </defs>
              </motion.svg>
            )}
            <div className="relative z-10 drop-shadow-[0_18px_45px_rgba(255,140,66,0.28)]">
              <LotEmblem lot={teamLot} size={136} animated={!prefersReduced} />
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.2em] border mb-3 ${
              summary.completedEarly
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-400/30'
                : 'bg-orange-400/10 text-orange-300 border-orange-400/30'
            }`}
          >
            {summary.reasonLabel}
          </span>

          {/* GRAND Team Name */}
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-[#F8F9FA]">
            {team?.teamName || 'TEAM'}
          </h1>

          <p className="mt-2 text-sm sm:text-base font-extrabold uppercase tracking-[0.26em] bg-gradient-to-r from-orange-300 via-amber-300 to-orange-500 bg-clip-text text-transparent">
            Competition Completed
          </p>

          <p className="mt-2.5 max-w-xl text-sm text-[#8B95A5]">
            Thank you for competing in DEXUS Python Clash. Your solutions and execution records
            have been locked for manual judge review.
          </p>
        </motion.section>

        {/* B. Architectural Performance Metrics Strip */}
        <motion.section
          initial={{ opacity: 0, y: prefersReduced ? 0 : 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12 }}
          className="border-y border-white/[0.08] bg-white/[0.015] backdrop-blur-sm"
        >
          <div className="grid grid-cols-2 sm:grid-cols-5">
            <div className="p-4 sm:p-5 text-center border-b sm:border-b-0 border-white/[0.06]">
              <div className="text-2xl font-black font-mono text-[#F8F9FA]">
                {summary.submittedCount}
                <span className="text-sm text-[#6E7785]">/5</span>
              </div>
              <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[#7E8898]">
                Submitted
              </div>
            </div>

            <div className="p-4 sm:p-5 text-center border-l border-b sm:border-b-0 border-white/[0.06]">
              <div className="text-2xl font-black font-mono text-emerald-300">
                {summary.allPassedCount}
                <span className="text-sm text-[#6E7785]">/5</span>
              </div>
              <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[#7E8898]">
                All Cases Passed
              </div>
            </div>

            <div className="p-4 sm:p-5 text-center sm:border-l border-b sm:border-b-0 border-white/[0.06]">
              <div className="text-2xl font-black font-mono bg-gradient-to-r from-orange-300 to-amber-400 bg-clip-text text-transparent">
                {summary.totalPassedCases}
                <span className="text-sm text-[#6E7785]">/{summary.totalPossibleCases}</span>
              </div>
              <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[#7E8898]">
                Cases Passed
              </div>
            </div>

            <div className="p-4 sm:p-5 text-center border-l border-b sm:border-b-0 border-white/[0.06]">
              <div className="text-2xl font-black font-mono text-[#CBD5E1]">
                {summary.totalEvaluatedCases}
                <span className="text-sm text-[#6E7785]">/{summary.totalPossibleCases}</span>
              </div>
              <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[#7E8898]">
                Evaluated
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 p-4 sm:p-5 text-center sm:border-l border-white/[0.06]">
              <div className="text-xl sm:text-2xl font-black font-mono text-[#F8F9FA]">
                {summary.elapsedLabel}
              </div>
              <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[#7E8898]">
                {summary.completedEarly
                  ? `Left ${summary.remainingLabel}`
                  : 'Time Spent'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-t border-white/[0.06] text-[11px] text-[#7E8898] font-mono">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-orange-400/75" />
              Started: {summary.startTime ? formatIST(summary.startTime) : '—'}
            </span>
            <span>
              Finalized: {summary.endTime ? formatIST(summary.endTime) : '—'}
            </span>
          </div>
        </motion.section>

        {/* C. Individual Question Results */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-[0.22em] text-[#8B95A5]">
              Question Breakdown
            </h2>
            {loading && (
              <span className="inline-flex items-center gap-1.5 text-xs text-orange-300">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Syncing records...
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            {questionRows.map((row) => {
              const isExpanded = expandedQ === row.questionId;
              const isAllPassed = row.accepted;
              const isSubmitted = row.submissionStatus === 'Submitted';

              return (
                <div
                  key={row.questionId}
                  className="rounded-xl border border-white/[0.08] bg-[#0B0E14]/90 overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedQ(isExpanded ? null : row.questionId)
                    }
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                          isAllPassed
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                            : isSubmitted
                              ? 'bg-orange-400/15 text-orange-300 border border-orange-400/30'
                              : 'bg-white/[0.04] text-[#7E8898] border border-white/[0.08]'
                        }`}
                      >
                        Q{row.number}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm sm:text-base font-semibold text-[#F8F9FA] truncate">
                          {row.questionTitle}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#7E8898]">
                          <span>{row.submissionStatus}</span>
                          <span>•</span>
                          <span
                            className={
                              isAllPassed
                                ? 'text-emerald-300'
                                : row.passedTestCases > 0
                                  ? 'text-orange-300'
                                  : 'text-[#7E8898]'
                            }
                          >
                            {row.evaluationStatus}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <div className="text-sm font-mono font-bold text-[#F8F9FA]">
                          {row.passedTestCases}/{row.totalTestCases}
                        </div>
                        <div className="text-[10px] uppercase tracking-wider text-[#6E7785]">
                          Passed
                        </div>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-[#7E8898] transition-transform duration-200 ${
                          isExpanded ? 'rotate-180 text-orange-300' : ''
                        }`}
                      />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden border-t border-white/[0.06]"
                      >
                        <div className="p-5 space-y-4 bg-[#07090D]">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8B95A5]">
                            <span>
                              Final submission:{' '}
                              <span className="font-mono text-[#CBD5E1]">
                                {row.lastSubmittedAt
                                  ? formatIST(row.lastSubmittedAt)
                                  : 'Not submitted'}
                              </span>
                            </span>
                            <span>
                              Failed evaluated cases:{' '}
                              <span className="font-mono text-[#CBD5E1]">
                                {row.failedTestCases}
                              </span>
                            </span>
                          </div>

                          {row.executionError && (
                            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-500/10 border border-red-400/25 text-xs text-red-300">
                              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                              <span className="font-mono">{row.executionError}</span>
                            </div>
                          )}

                          {/* Final Code Viewer */}
                          <div className="rounded-lg overflow-hidden border border-white/[0.08]">
                            <div className="px-3.5 py-2 bg-[#0D1117] border-b border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-[#8B95A5]">
                              <span>Final Submitted Python Code</span>
                              <span>Read-Only</span>
                            </div>
                            <Editor
                              height="210px"
                              defaultLanguage="python"
                              value={row.finalCode}
                              theme="vs-dark"
                              options={{
                                readOnly: true,
                                minimap: { enabled: false },
                                fontSize: 13,
                                lineNumbers: 'on',
                                scrollBeyondLastLine: false,
                                automaticLayout: true,
                                padding: { top: 10, bottom: 10 },
                              }}
                            />
                          </div>

                          {/* Submission History */}
                          {row.attempts.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7E8898]">
                                <History className="w-3.5 h-3.5 text-orange-400/80" />
                                Submission History ({row.attempts.length})
                              </div>
                              <div className="divide-y divide-white/[0.05] rounded-lg border border-white/[0.06] bg-[#0B0E14]">
                                {row.attempts.map((att, idx) => {
                                  const isLatest = idx === row.attempts.length - 1;
                                  return (
                                    <div
                                      key={att.id || idx}
                                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                                    >
                                      <div className="flex items-center gap-2.5">
                                        {att.accepted ? (
                                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                        ) : (
                                          <XCircle className="w-3.5 h-3.5 text-red-400" />
                                        )}
                                        <span className="font-mono text-[#E2E8F0]">
                                          Attempt #{idx + 1}
                                        </span>
                                        {isLatest && (
                                          <span className="px-2 py-0.5 rounded bg-orange-400/15 text-orange-300 text-[10px] font-semibold uppercase tracking-wider">
                                            Latest
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-4 font-mono text-[#8B95A5]">
                                        <span>
                                          {att.passedTestCases ?? 0}/{row.totalTestCases} passed
                                        </span>
                                        <span>
                                          {formatIST(att.submittedAt || att.clientSubmittedAt)}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
