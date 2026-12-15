import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Circle,
  AlertCircle,
  Loader2,
  Code2,
  FileText,
  Trophy,
  PanelLeftClose,
  PanelLeftOpen,
  Clock,
  Lock,
} from 'lucide-react';
import { QUESTIONS, getQuestionById } from '../data/questions';
import { pythonRunner } from '../engine/pythonRunner';
import {
  QUESTION_STATUS,
  loadAllQuestionProgress,
  writeLocalQuestionState,
  syncQuestionProgressToFirestore,
  saveSubmissionAttempt,
} from '../firebase/progressService';
import {
  ensureCompetitionSession,
  finalizeCompetitionAtomic,
  readPendingFinalization,
} from '../firebase/sessionService';
import { COMPETITION_DURATION_MS } from '../utils/timeUtils';
import TopNavBar from './TopNavBar';
import PyodideLoaderOverlay from './PyodideLoaderOverlay';
import ProtectedPythonEditor, {
  ensureProtectedSignature,
} from './ProtectedPythonEditor';
import TestResultsPanel from './TestResultsPanel';

const DESC_COLLAPSED_KEY = 'dexus:python-clash:desc-collapsed';
const DESC_WIDTH_KEY = 'dexus:python-clash:desc-width';

function DifficultyPill({ difficulty }) {
  const cls =
    difficulty === 'Easy'
      ? 'bg-[#35C98B]/15 text-[#35C98B] border-[#35C98B]/30'
      : difficulty === 'Medium'
        ? 'bg-orange-400/15 text-orange-300 border-orange-400/30'
        : 'bg-[#EF6464]/15 text-[#EF6464] border-[#EF6464]/30';

  return (
    <span
      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${cls}`}
    >
      {difficulty}
    </span>
  );
}

function StatusIcon({ status }) {
  if (status === QUESTION_STATUS.ACCEPTED) {
    return <CheckCircle2 className="w-3.5 h-3.5 text-[#35C98B] shrink-0" />;
  }
  if (status === QUESTION_STATUS.RUNNING) {
    return <Loader2 className="w-3.5 h-3.5 text-orange-400 animate-spin shrink-0" />;
  }
  if (
    status === QUESTION_STATUS.WRONG_ANSWER ||
    status === QUESTION_STATUS.RUNTIME_ERROR
  ) {
    return <AlertCircle className="w-3.5 h-3.5 text-[#EF6464] shrink-0" />;
  }
  if (status === QUESTION_STATUS.ATTEMPTED) {
    return (
      <Circle className="w-3 h-3 text-orange-400 fill-orange-400/30 shrink-0" />
    );
  }
  return <Circle className="w-3 h-3 text-zinc-600 shrink-0" />;
}

export default function Workspace({
  user,
  team,
  initialProgressMap,
  initialSession,
  onFinalized,
  onLogout,
}) {
  const [selectedQuestionId, setSelectedQuestionId] = useState(
    QUESTIONS[0].questionId
  );
  const [progressMap, setProgressMap] = useState(() => {
    if (initialProgressMap) return initialProgressMap;
    const initial = {};
    for (const q of QUESTIONS) {
      initial[q.questionId] = {
        questionId: q.questionId,
        code: `${q.functionSignature}\n${q.starterBody}`,
        status: QUESTION_STATUS.NOT_ATTEMPTED,
        accepted: false,
        acceptedCode: null,
        acceptedAtMs: null,
        totalSubmissionAttempts: 0,
        passedTestCases: 0,
        totalTestCases: q.submissionTestCases.length,
        failedTestCaseNumber: null,
        expectedOutput: null,
        actualOutput: null,
        executionError: null,
        lastSubmittedAtMs: null,
        updatedAtMs: 0,
      };
    }
    return initial;
  });

  const [descriptionCollapsed, setDescriptionCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(DESC_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [problemWidthPct, setProblemWidthPct] = useState(() => {
    try {
      const saved = Number(window.localStorage.getItem(DESC_WIDTH_KEY));
      return saved >= 24 && saved <= 52 ? saved : 38;
    } catch {
      return 38;
    }
  });

  const [session, setSession] = useState(initialSession || null);
  const [remainingMs, setRemainingMs] = useState(() =>
    initialSession?.deadlineAtMs
      ? Math.max(0, initialSession.deadlineAtMs - Date.now())
      : COMPETITION_DURATION_MS
  );
  const [finalizationBanner, setFinalizationBanner] = useState(null);
  const [isFinalizing, setIsFinalizing] = useState(false);

  const [loadingProgress, setLoadingProgress] = useState(!initialProgressMap);
  const [runtimeStage, setRuntimeStage] = useState(pythonRunner.stage);
  const [showLoaderOverlay, setShowLoaderOverlay] = useState(false);
  const [mobileView, setMobileView] = useState('problem');

  const [editorHeightPct, setEditorHeightPct] = useState(64);
  const [testPanelCollapsed, setTestPanelCollapsed] = useState(false);

  const mainSplitRef = useRef(null);
  const rightColumnRef = useRef(null);
  const activeDragRef = useRef(null);

  const [runOutputsByQ, setRunOutputsByQ] = useState({});
  const [submissionResultsByQ, setSubmissionResultsByQ] = useState({});
  const [activeBottomTab, setActiveBottomTab] = useState('cases');
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionMode, setExecutionMode] = useState(null);
  const [submitProgress, setSubmitProgress] = useState(null);
  const [acceptedBanner, setAcceptedBanner] = useState(null);

  const selectedQuestionRef = useRef(selectedQuestionId);
  selectedQuestionRef.current = selectedQuestionId;

  const progressMapRef = useRef(progressMap);
  progressMapRef.current = progressMap;

  const sessionRef = useRef(session);
  sessionRef.current = session;

  const finalizingRef = useRef(false);
  const firestoreSyncTimersRef = useRef({});

  const toggleDescriptionCollapsed = useCallback(() => {
    setDescriptionCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(DESC_COLLAPSED_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Drag resize handlers
  useEffect(() => {
    const handlePointerMove = (e) => {
      if (activeDragRef.current === 'horizontal' && mainSplitRef.current) {
        const rect = mainSplitRef.current.getBoundingClientRect();
        if (rect.width <= 0) return;
        const pct = Math.min(
          52,
          Math.max(24, ((e.clientX - rect.left) / rect.width) * 100)
        );
        setProblemWidthPct(pct);
        try {
          window.localStorage.setItem(DESC_WIDTH_KEY, String(Math.round(pct)));
        } catch {
          // ignore
        }
      } else if (
        activeDragRef.current === 'vertical' &&
        rightColumnRef.current
      ) {
        const rect = rightColumnRef.current.getBoundingClientRect();
        if (rect.height <= 0) return;
        const pct = Math.min(
          80,
          Math.max(36, ((e.clientY - rect.top) / rect.height) * 100)
        );
        setEditorHeightPct(pct);
      }
    };

    const handlePointerUp = () => {
      if (activeDragRef.current) {
        activeDragRef.current = null;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const startDrag = (mode) => {
    activeDragRef.current = mode;
    document.body.style.cursor =
      mode === 'horizontal' ? 'col-resize' : 'row-resize';
    document.body.style.userSelect = 'none';
  };

  // Initialize Pyodide lazily once
  useEffect(() => {
    const unsubscribe = pythonRunner.subscribeStage((stage) => {
      setRuntimeStage(stage);
      if (stage === 'ready') {
        setTimeout(() => setShowLoaderOverlay(false), 350);
      }
    });

    pythonRunner.init().catch(() => {});

    return () => {
      unsubscribe();
      Object.values(firestoreSyncTimersRef.current).forEach((t) =>
        clearTimeout(t)
      );
    };
  }, []);

  // Load saved progress + persistent competition session only if not preloaded by EnvironmentLoaderPage
  useEffect(() => {
    if (initialProgressMap && initialSession) {
      setLoadingProgress(false);
      return;
    }

    let active = true;
    setLoadingProgress(true);

    Promise.all([
      loadAllQuestionProgress({
        teamId: team.teamId,
        uid: user.uid,
        questions: QUESTIONS,
      }),
      ensureCompetitionSession({
        teamId: team.teamId,
        uid: user.uid,
      }),
    ])
      .then(([loadedProgress, loadedSession]) => {
        if (!active) return;
        setProgressMap(loadedProgress);
        setSession(loadedSession);
        setLoadingProgress(false);

        if (loadedSession.status === 'accepted') {
          setRemainingMs(0);
          setFinalizationBanner({
            status: 'accepted',
            message: 'All 5 challenges accepted and finalized.',
          });
        } else if (loadedSession.status === 'time_expired') {
          setRemainingMs(0);
          setFinalizationBanner({
            status: 'time_expired',
            message: 'Competition time has expired. Final report submitted.',
          });
        } else {
          const left = Math.max(0, loadedSession.deadlineAtMs - Date.now());
          setRemainingMs(left);
        }
      })
      .catch(() => {
        if (active) setLoadingProgress(false);
      });

    return () => {
      active = false;
    };
  }, [team.teamId, user.uid]);

  // Retry any offline pending finalization when back online
  useEffect(() => {
    const retryPending = async () => {
      const pending = readPendingFinalization(team.teamId);
      if (!pending) return;
      try {
        await finalizeCompetitionAtomic({
          team: pending.team,
          uid: pending.uid,
          session: pending.session,
          reason: pending.reason,
          questionProgressMap: pending.questionProgressMap,
          questions: QUESTIONS,
        });
      } catch {
        // Will retry on next online event or login
      }
    };

    retryPending();
    window.addEventListener('online', retryPending);
    return () => window.removeEventListener('online', retryPending);
  }, [team.teamId]);

  const handleFinalization = useCallback(
    async ({ reason, customProgressMap }) => {
      if (finalizingRef.current) return;
      const activeSession = sessionRef.current;
      if (!activeSession || activeSession.status !== 'active') return;

      finalizingRef.current = true;
      setIsFinalizing(true);

      try {
        let workingMap = { ...(customProgressMap || progressMapRef.current) };

        if (reason === 'time_expired') {
          const updatedMap = { ...workingMap };
          for (const q of QUESTIONS) {
            const item = updatedMap[q.questionId];
            if (item?.accepted) continue;

            const starterCode = `${q.functionSignature}\n${q.starterBody}`;
            const hasModifiedCode = item?.code && item.code !== starterCode;

            if (hasModifiedCode && pythonRunner.stage === 'ready') {
              try {
                const res = await pythonRunner.runSubmissionTests({
                  question: q,
                  code: item.code,
                });
                if (!res.stale) {
                  updatedMap[q.questionId] = {
                    ...item,
                    status: res.accepted ? QUESTION_STATUS.ACCEPTED : res.status,
                    accepted: Boolean(res.accepted),
                    acceptedCode: res.accepted ? item.code : item.acceptedCode,
                    acceptedAtMs: res.accepted ? Date.now() : item.acceptedAtMs,
                    passedTestCases: res.passedTestCases,
                    totalTestCases: res.totalTestCases,
                    failedTestCaseNumber: res.failedCaseNumber ?? null,
                    expectedOutput: res.failureDetail?.expectedDisplay ?? null,
                    actualOutput: res.failureDetail?.actualDisplay ?? null,
                    executionError: res.failureDetail?.error ?? null,
                  };
                }
              } catch {
                updatedMap[q.questionId] = {
                  ...item,
                  status:
                    item.status === QUESTION_STATUS.NOT_ATTEMPTED
                      ? QUESTION_STATUS.NOT_EXECUTED
                      : item.status,
                };
              }
            } else if (!item?.lastSubmittedAtMs) {
              updatedMap[q.questionId] = {
                ...item,
                status: QUESTION_STATUS.NOT_EXECUTED,
              };
            }
          }
          workingMap = updatedMap;
          setProgressMap(updatedMap);
        }

        const txRes = await finalizeCompetitionAtomic({
          team,
          uid: user.uid,
          session: activeSession,
          reason,
          questionProgressMap: workingMap,
          questions: QUESTIONS,
        });

        const nextStatus = reason === 'all_accepted' ? 'accepted' : 'time_expired';
        const updatedSession = { ...activeSession, status: nextStatus };
        setSession(updatedSession);

        if (onFinalized) {
          onFinalized(txRes?.finalReport || null, updatedSession);
          return;
        }

        setFinalizationBanner({
          status: nextStatus,
          message:
            nextStatus === 'accepted'
              ? 'All 5 challenges accepted! Final competition report saved.'
              : 'Time expired (01:00:30). Your latest solutions and test results have been finalized.',
        });
      } catch {
        const nextStatus = reason === 'all_accepted' ? 'accepted' : 'time_expired';
        setSession((prev) => (prev ? { ...prev, status: nextStatus } : prev));
        setFinalizationBanner({
          status: nextStatus,
          message:
            'Competition ended. Report saved locally and will sync automatically when online.',
        });
      } finally {
        setIsFinalizing(false);
        finalizingRef.current = false;
      }
    },
    [team, user.uid]
  );

  // Persistent deadline countdown ticker
  useEffect(() => {
    if (!session || session.status !== 'active') return;

    const tick = () => {
      const left = Math.max(0, session.deadlineAtMs - Date.now());
      setRemainingMs(left);
      if (left <= 0 && !finalizingRef.current) {
        handleFinalization({ reason: 'time_expired' });
      }
    };

    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [session, handleFinalization]);

  const isLocked =
    Boolean(session && session.status !== 'active') ||
    remainingMs <= 0 ||
    isFinalizing;

  const currentQuestion = getQuestionById(selectedQuestionId);
  const currentProgress = progressMap[currentQuestion.questionId];

  const acceptedQuestionIds = useMemo(
    () =>
      new Set(
        QUESTIONS.filter(
          (q) =>
            progressMap[q.questionId]?.accepted ||
            progressMap[q.questionId]?.status === QUESTION_STATUS.ACCEPTED
        ).map((q) => q.questionId)
      ),
    [progressMap]
  );

  const completedCount = acceptedQuestionIds.size;

  const handleCodeChange = useCallback(
    (nextCode) => {
      if (isLocked) return;
      const qId = selectedQuestionRef.current;
      const qObj = getQuestionById(qId);
      const guardedCode = ensureProtectedSignature(
        nextCode,
        qObj.functionSignature,
        qObj.starterBody
      );

      setProgressMap((prev) => {
        const prevItem = prev[qId];
        const nextStatus = prevItem.accepted
          ? QUESTION_STATUS.ACCEPTED
          : prevItem.status === QUESTION_STATUS.NOT_ATTEMPTED
            ? QUESTION_STATUS.ATTEMPTED
            : prevItem.status;

        const updatedItem = {
          ...prevItem,
          code: guardedCode,
          status: nextStatus,
          updatedAtMs: Date.now(),
        };

        writeLocalQuestionState(user.uid, qId, updatedItem);

        return {
          ...prev,
          [qId]: updatedItem,
        };
      });
    },
    [isLocked, user.uid]
  );

  const handleRun = useCallback(async () => {
    if (isExecuting || isLocked) return;
    const q = getQuestionById(selectedQuestionRef.current);
    const codeSnapshot = progressMap[q.questionId].code;

    setIsExecuting(true);
    setExecutionMode('run');
    setTestPanelCollapsed(false);
    setActiveBottomTab('run');
    setMobileView('code');

    try {
      const res = await pythonRunner.runSampleTests({
        question: q,
        code: codeSnapshot,
      });

      if (res.stale) return;

      setRunOutputsByQ((prev) => ({
        ...prev,
        [q.questionId]: {
          ...res,
          timestamp: Date.now(),
        },
      }));

      setProgressMap((prev) => {
        const currentItem = prev[q.questionId];
        if (currentItem.accepted) return prev;
        const nextStatus = QUESTION_STATUS.ATTEMPTED;
        const updatedItem = {
          ...currentItem,
          status: nextStatus,
          updatedAtMs: Date.now(),
        };
        writeLocalQuestionState(user.uid, q.questionId, updatedItem);
        return { ...prev, [q.questionId]: updatedItem };
      });
    } finally {
      setIsExecuting(false);
      setExecutionMode(null);
    }
  }, [isExecuting, isLocked, progressMap, user.uid]);

  const handleSubmit = useCallback(async () => {
    if (isExecuting || isLocked) return;
    const q = getQuestionById(selectedQuestionRef.current);
    const prevItem = progressMap[q.questionId];
    const codeSnapshot = prevItem.code;
    const prevStatus = prevItem.status;
    const wasAlreadyAccepted = Boolean(
      prevItem.accepted || prevStatus === QUESTION_STATUS.ACCEPTED
    );

    setIsExecuting(true);
    setExecutionMode('submit');
    setTestPanelCollapsed(false);
    setActiveBottomTab('submission');
    setMobileView('code');
    setSubmitProgress({
      current: 1,
      total: q.submissionTestCases.length,
    });

    setProgressMap((prev) => ({
      ...prev,
      [q.questionId]: {
        ...prev[q.questionId],
        status: QUESTION_STATUS.RUNNING,
      },
    }));

    try {
      const res = await pythonRunner.runSubmissionTests({
        question: q,
        code: codeSnapshot,
        onProgress: (p) => setSubmitProgress(p),
      });

      if (res.stale) {
        setProgressMap((prev) => ({
          ...prev,
          [q.questionId]: {
            ...prev[q.questionId],
            status: prevStatus,
          },
        }));
        return;
      }

      setSubmissionResultsByQ((prev) => ({
        ...prev,
        [q.questionId]: {
          ...res,
          timestamp: Date.now(),
        },
      }));

      const nextAttempts = (prevItem.totalSubmissionAttempts || 0) + 1;
      const nowMs = Date.now();
      const isNowAccepted = Boolean(res.accepted || wasAlreadyAccepted);
      const finalStatus = isNowAccepted
        ? QUESTION_STATUS.ACCEPTED
        : res.status;

      const acceptedCodeToKeep = res.accepted
        ? codeSnapshot
        : prevItem.acceptedCode || null;
      const acceptedAtToKeep = res.accepted
        ? prevItem.acceptedAtMs || nowMs
        : prevItem.acceptedAtMs || null;

      const updatedItem = {
        ...prevItem,
        code: codeSnapshot,
        status: finalStatus,
        accepted: isNowAccepted,
        acceptedCode: acceptedCodeToKeep,
        acceptedAtMs: acceptedAtToKeep,
        totalSubmissionAttempts: nextAttempts,
        passedTestCases: res.accepted
          ? res.totalTestCases
          : wasAlreadyAccepted
            ? prevItem.passedTestCases
            : res.passedTestCases,
        totalTestCases: res.totalTestCases,
        failedTestCaseNumber: res.accepted
          ? null
          : res.failedCaseNumber ?? null,
        expectedOutput: res.failureDetail?.expectedDisplay ?? null,
        actualOutput: res.failureDetail?.actualDisplay ?? null,
        executionError: res.failureDetail?.error ?? null,
        lastSubmittedAtMs: nowMs,
        updatedAtMs: nowMs,
      };

      const nextMap = {
        ...progressMapRef.current,
        [q.questionId]: updatedItem,
      };

      writeLocalQuestionState(user.uid, q.questionId, updatedItem);
      setProgressMap(nextMap);

      await Promise.all([
        syncQuestionProgressToFirestore({
          teamId: team.teamId,
          questionId: q.questionId,
          code: codeSnapshot,
          status: finalStatus,
          accepted: isNowAccepted,
          acceptedCode: acceptedCodeToKeep,
          acceptedAtMs: acceptedAtToKeep,
          totalSubmissionAttempts: nextAttempts,
          passedTestCases: updatedItem.passedTestCases,
          totalTestCases: updatedItem.totalTestCases,
          failedTestCaseNumber: updatedItem.failedTestCaseNumber,
          expectedOutput: updatedItem.expectedOutput,
          actualOutput: updatedItem.actualOutput,
          executionError: updatedItem.executionError,
          isSubmission: true,
        }),
        saveSubmissionAttempt({
          team,
          uid: user.uid,
          question: q,
          submittedCode: codeSnapshot,
          result: res,
          attemptNumber: nextAttempts,
        }),
      ]).catch(() => {});

      if (res.accepted) {
        const updatedAcceptedIds = new Set(acceptedQuestionIds);
        updatedAcceptedIds.add(q.questionId);

        if (updatedAcceptedIds.size === QUESTIONS.length) {
          await handleFinalization({
            reason: 'all_accepted',
            customProgressMap: nextMap,
          });
        } else {
          setAcceptedBanner({
            questionNumber: q.number,
            title: q.title,
            completed: updatedAcceptedIds.size,
          });
          setTimeout(() => setAcceptedBanner(null), 3800);
        }
      }
    } finally {
      setIsExecuting(false);
      setExecutionMode(null);
      setSubmitProgress(null);
    }
  }, [
    acceptedQuestionIds,
    handleFinalization,
    isExecuting,
    isLocked,
    progressMap,
    team,
    user.uid,
  ]);

  const descriptionParts = useMemo(() => {
    const lines = currentQuestion.description.split('\n');
    const intro = [];
    const rules = [];
    for (const line of lines) {
      const m = line.match(/^(\d+)\.\s+(.*)$/);
      if (m) {
        rules.push({ num: m[1], text: m[2] });
      } else if (rules.length === 0) {
        intro.push(line);
      } else if (line.trim()) {
        rules[rules.length - 1].text += ` ${line.trim()}`;
      }
    }
    return {
      intro: intro.join('\n').trim(),
      rules,
    };
  }, [currentQuestion.description]);

  return (
    <div className="h-screen w-full flex flex-col bg-[#050608] text-[#F8F9FA] overflow-hidden">
      <TopNavBar
        team={team}
        selectedQuestionId={selectedQuestionId}
        onSelectQuestion={setSelectedQuestionId}
        progressMap={progressMap}
        completedCount={completedCount}
        remainingMs={remainingMs}
        sessionStatus={session?.status || 'active'}
        runtimeStage={runtimeStage}
        onLogout={onLogout}
      />

      <PyodideLoaderOverlay
        stage={runtimeStage}
        visible={showLoaderOverlay}
        onRetry={() => {
          pythonRunner.terminateWorker();
          pythonRunner.init().catch(() => {});
        }}
      />

      {/* Accepted Question Toast */}
      <AnimatePresence>
        {acceptedBanner && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[#0B0E14] border border-[#35C98B]/50 shadow-xl flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-4 h-4 text-[#35C98B]" />
            <span className="text-xs font-semibold text-white">
              Question {acceptedBanner.questionNumber} Accepted ·{' '}
              <span className="text-[#35C98B] font-mono">
                {acceptedBanner.completed}/{QUESTIONS.length}
              </span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Competition Ended / Completed Modal */}
      <AnimatePresence>
        {finalizationBanner && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#050608]/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="w-full max-w-md bg-[#0B0E14] border border-orange-400/40 rounded-2xl p-6 text-center shadow-2xl"
            >
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4 ${
                  finalizationBanner.status === 'accepted'
                    ? 'bg-[#35C98B]/15 text-[#35C98B]'
                    : 'bg-orange-400/15 text-orange-300'
                }`}
              >
                {finalizationBanner.status === 'accepted' ? (
                  <Trophy className="w-6 h-6" />
                ) : (
                  <Clock className="w-6 h-6" />
                )}
              </div>
              <div className="text-xs font-mono uppercase tracking-wider text-orange-300 mb-1">
                {completedCount}/{QUESTIONS.length} Challenges Accepted
              </div>
              <h2 className="text-lg font-bold text-white">
                {finalizationBanner.status === 'accepted'
                  ? 'Competition Completed!'
                  : 'Competition Time Ended'}
              </h2>
              <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                {finalizationBanner.message}
              </p>

              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setFinalizationBanner(null)}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#050608] border border-white/15 text-xs font-medium text-white hover:bg-white/[0.06] cursor-pointer"
                >
                  View Locked Code
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex-1 py-2 px-3 rounded-lg bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500 text-[#050608] text-xs font-bold cursor-pointer"
                >
                  Logout
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Locked Status Banner */}
      {isLocked && !finalizationBanner && (
        <div className="shrink-0 bg-orange-400/10 border-b border-orange-400/30 px-4 py-1.5 flex items-center justify-center gap-2 text-xs text-orange-300">
          <Lock className="w-3.5 h-3.5" />
          <span>
            Competition finalized (
            {session?.status === 'accepted' ? 'All 5 Accepted' : 'Time Expired'}
            ). Editor is read-only.
          </span>
        </div>
      )}

      {/* Tablet/Mobile Top Question Bar + Problem/Editor Switcher */}
      <div className="lg:hidden shrink-0 bg-[#0B0E14] border-b border-white/[0.08] px-3 py-2 flex flex-col gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {QUESTIONS.map((q) => {
            const active = q.questionId === currentQuestion.questionId;
            const accepted = progressMap[q.questionId]?.accepted;
            return (
              <button
                key={q.questionId}
                type="button"
                onClick={() => setSelectedQuestionId(q.questionId)}
                className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 cursor-pointer border ${
                  active
                    ? 'bg-orange-400/15 border-orange-400/60 text-orange-300'
                    : 'bg-[#050608] border-white/10 text-zinc-400'
                }`}
              >
                <span>
                  {q.number}. {q.shortTitle}
                </span>
                {accepted && (
                  <CheckCircle2 className="w-3 h-3 text-[#35C98B]" />
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-1 bg-[#050608] p-1 rounded-lg border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setMobileView('problem')}
            className={`py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
              mobileView === 'problem'
                ? 'bg-[#0B0E14] text-white'
                : 'text-zinc-400'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-orange-400" />
            Problem
          </button>
          <button
            type="button"
            onClick={() => setMobileView('code')}
            className={`py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
              mobileView === 'code'
                ? 'bg-[#0B0E14] text-white'
                : 'text-zinc-400'
            }`}
          >
            <Code2 className="w-3.5 h-3.5 text-[#35C98B]" />
            Editor
          </button>
        </div>
      </div>

      {/* Main Split Workspace (No Sidebar — Full Horizontal Space) */}
      <main
        ref={mainSplitRef}
        className="flex-1 min-w-0 min-h-0 flex flex-col lg:flex-row gap-2.5 p-2.5 overflow-hidden bg-[#050608]"
      >
        {/* Independently Collapsible Problem Description Panel */}
        {descriptionCollapsed ? (
          <div className="hidden lg:flex flex-col items-center py-2.5 px-1.5 bg-[#0B0E14] border border-white/[0.08] rounded-xl shrink-0">
            <button
              type="button"
              onClick={toggleDescriptionCollapsed}
              title="Expand problem description"
              aria-label="Expand problem description"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-orange-300 hover:bg-[#050608] transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
            <span
              style={{ writingMode: 'vertical-rl' }}
              className="mt-3 text-[11px] font-semibold uppercase tracking-widest text-zinc-400 rotate-180 select-none"
            >
              Description
            </span>
          </div>
        ) : (
          <section
            style={{ '--problem-w': `${problemWidthPct}%` }}
            className={`${
              mobileView === 'problem' ? 'flex' : 'hidden'
            } lg:flex lg:w-[var(--problem-w)] flex-col min-h-0 bg-[#0B0E14] border border-white/[0.08] rounded-xl lg:shrink-0 overflow-hidden`}
          >
            <div className="h-10 shrink-0 px-4 border-b border-white/[0.08] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-orange-300">
                  Description
                </span>
                <span className="text-[11px] text-zinc-400">
                  · Q{currentQuestion.number}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <StatusIcon status={currentProgress?.status} />
                <button
                  type="button"
                  onClick={toggleDescriptionCollapsed}
                  title="Collapse problem description"
                  aria-label="Collapse problem description"
                  className="hidden lg:inline-flex p-1 rounded text-zinc-400 hover:text-white hover:bg-[#050608] transition-colors cursor-pointer"
                >
                  <PanelLeftClose className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
              {loadingProgress ? (
                <div className="space-y-4">
                  <div className="h-6 w-2/3 rounded skeleton-shimmer" />
                  <div className="h-24 w-full rounded skeleton-shimmer" />
                  <div className="h-28 w-full rounded skeleton-shimmer" />
                </div>
              ) : (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentQuestion.questionId}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16 }}
                    className="space-y-5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <DifficultyPill difficulty={currentQuestion.difficulty} />
                      <span className="px-2 py-0.5 rounded bg-[#050608] border border-white/[0.08] text-[10px] font-medium text-zinc-400">
                        {currentQuestion.category}
                      </span>
                    </div>

                    <div>
                      <h1 className="text-xl font-bold text-[#F8F9FA] tracking-tight leading-snug">
                        {currentQuestion.title}
                      </h1>
                      {descriptionParts.intro && (
                        <p className="mt-2.5 text-[13.5px] leading-relaxed text-zinc-400 whitespace-pre-line">
                          {descriptionParts.intro}
                        </p>
                      )}
                    </div>

                    {descriptionParts.rules.length > 0 && (
                      <div className="divide-y divide-white/10 border-y border-white/10">
                        {descriptionParts.rules.map((r) => (
                          <div
                            key={r.num}
                            className="py-2.5 flex items-start gap-3 text-[13px] text-zinc-200"
                          >
                            <span className="w-5 h-5 rounded-full bg-[#050608] border border-white/15 text-[11px] font-mono font-semibold text-zinc-400 flex items-center justify-center shrink-0 mt-0.5">
                              {r.num}
                            </span>
                            <span className="leading-relaxed">{r.text}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-3 text-xs">
                      <div>
                        <h3 className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                          Input / Arguments
                        </h3>
                        <div className="font-mono text-zinc-200 whitespace-pre-line leading-relaxed">
                          {currentQuestion.inputDescription}
                        </div>
                      </div>
                      <div>
                        <h3 className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                          Return Value
                        </h3>
                        <div className="font-mono text-zinc-200 leading-relaxed">
                          {currentQuestion.returnDescription}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-white/10">
                      <h3 className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Examples
                      </h3>
                      {currentQuestion.sampleTestCases.map((ex, i) => (
                        <div
                          key={ex.id}
                          className="p-3 rounded-lg bg-[#050608] border border-white/[0.08] space-y-1.5 text-xs"
                        >
                          <div className="text-[11px] font-semibold text-orange-300">
                            Example {i + 1}
                          </div>
                          <div className="font-mono text-zinc-200 break-all">
                            <span className="text-zinc-500">Input: </span>
                            {ex.input}
                          </div>
                          <div className="font-mono text-[#35C98B] break-all">
                            <span className="text-zinc-500">Output: </span>
                            {JSON.stringify(ex.expected)}
                          </div>
                          {ex.explanation && (
                            <p className="text-zinc-400 leading-relaxed">
                              {ex.explanation}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 pt-2 border-t border-white/10">
                      <h3 className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Constraints
                      </h3>
                      <ul className="space-y-1">
                        {currentQuestion.constraints.map((c, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs font-mono text-zinc-400"
                          >
                            <span className="text-orange-400">•</span>
                            <span>{c}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </motion.div>
                </AnimatePresence>
              )}
            </div>
          </section>
        )}

        {/* Draggable Vertical Splitter */}
        {!descriptionCollapsed && (
          <div
            onPointerDown={() => startDrag('horizontal')}
            title="Drag to resize problem description width"
            className="hidden lg:block w-1 shrink-0 rounded-full bg-transparent hover:bg-orange-400/60 transition-colors cursor-col-resize"
          />
        )}

        {/* Monaco Code Editor + Test Case Panel */}
        <section
          ref={rightColumnRef}
          className={`${
            mobileView === 'code' ? 'flex' : 'hidden'
          } lg:flex flex-1 min-w-0 min-h-0 flex-col overflow-hidden`}
        >
          <div
            style={
              testPanelCollapsed
                ? { flex: 1 }
                : { height: `${editorHeightPct}%` }
            }
            className="min-h-[220px] shrink-0"
          >
            <ProtectedPythonEditor
              question={currentQuestion}
              code={currentProgress?.code || ''}
              progress={currentProgress}
              onChange={handleCodeChange}
              onRun={handleRun}
              onSubmit={handleSubmit}
              isExecuting={isExecuting}
              executionMode={executionMode}
              submitProgress={submitProgress}
              isLocked={isLocked}
            />
          </div>

          {!testPanelCollapsed && (
            <div
              onPointerDown={() => startDrag('vertical')}
              title="Drag to resize editor and test case panel"
              className="hidden lg:block h-2 shrink-0 cursor-row-resize flex items-center justify-center group"
            >
              <div className="w-12 h-0.5 rounded-full bg-white/15 group-hover:bg-orange-400/70 transition-colors" />
            </div>
          )}

          <div
            className={
              testPanelCollapsed
                ? 'h-9 shrink-0 mt-2'
                : 'flex-1 min-h-[150px]'
            }
          >
            <TestResultsPanel
              question={currentQuestion}
              activeTab={activeBottomTab}
              onSelectTab={setActiveBottomTab}
              runOutput={runOutputsByQ[currentQuestion.questionId]}
              submissionResult={
                submissionResultsByQ[currentQuestion.questionId]
              }
              isExecuting={isExecuting}
              executionMode={executionMode}
              submitProgress={submitProgress}
              collapsed={testPanelCollapsed}
              onToggleCollapse={() => setTestPanelCollapsed((c) => !c)}
            />
          </div>
        </section>
      </main>
    </div>
  );
}
