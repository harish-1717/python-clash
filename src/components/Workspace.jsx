import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Circle,
  AlertCircle,
  Loader2,
  Code2,
  Trophy,
  PanelRightOpen,
  FlaskConical,
  X,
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
import ConsolePanel from './ConsolePanel';
import TestResultsPanel from './TestResultsPanel';
import {
  buildConsoleStateFromRun,
  buildConsoleStateFromSubmit,
} from '../utils/consoleOutput';

const EDITOR_WIDTH_KEY = 'dexus:python-clash:editor-width';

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

  const [descriptionOpen, setDescriptionOpen] = useState(false);

  const [editorWidthPct, setEditorWidthPct] = useState(() => {
    try {
      const saved = Number(window.localStorage.getItem(EDITOR_WIDTH_KEY));
      return saved >= 32 && saved <= 76 ? saved : 50;
    } catch {
      return 50;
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
  const [mobileView, setMobileView] = useState('code');

  const [testPanelCollapsed, setTestPanelCollapsed] = useState(false);

  const mainSplitRef = useRef(null);
  const activeDragRef = useRef(null);

  const [runOutputsByQ, setRunOutputsByQ] = useState({});
  const [consoleOutputsByQ, setConsoleOutputsByQ] = useState({});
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
  const lastSyncedCodeRef = useRef({});
  const syncSeqRef = useRef({});
  const lastSubmittedCodeRef = useRef({});

  // Drag resize handlers for Left (Compiler) / Right (Test Cases) split
  useEffect(() => {
    const handlePointerMove = (e) => {
      if (activeDragRef.current === 'horizontal' && mainSplitRef.current) {
        const rect = mainSplitRef.current.getBoundingClientRect();
        if (rect.width <= 0) return;
        const pct = Math.min(
          76,
          Math.max(32, ((e.clientX - rect.left) / rect.width) * 100)
        );
        setEditorWidthPct(pct);
        try {
          window.localStorage.setItem(EDITOR_WIDTH_KEY, String(Math.round(pct)));
        } catch {
          // ignore
        }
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

  const startDrag = (e) => {
    e?.preventDefault?.();
    activeDragRef.current = 'horizontal';
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const handleSeparatorKeyDown = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const delta = e.key === 'ArrowRight' ? 3 : -3;
    setEditorWidthPct((prev) => {
      const next = Math.min(76, Math.max(32, prev + delta));
      try {
        window.localStorage.setItem(EDITOR_WIDTH_KEY, String(Math.round(next)));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Initialize Pyodide lazily once
  useEffect(() => {
    let loaderHideTimer = null;
    const unsubscribe = pythonRunner.subscribeStage((stage) => {
      setRuntimeStage(stage);
      if (stage === 'ready') {
        loaderHideTimer = setTimeout(() => setShowLoaderOverlay(false), 350);
      }
    });

    pythonRunner.init().catch(() => {});

    return () => {
      unsubscribe();
      if (loaderHideTimer) clearTimeout(loaderHideTimer);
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

          // Persist every question's latest code, status, and auto-evaluated test results to Firestore
          // so judges can inspect all coding work even when the timer expires without manual submission.
          await Promise.allSettled(
            QUESTIONS.map((q) => {
              const item = updatedMap[q.questionId];
              if (!item) return Promise.resolve();
              return syncQuestionProgressToFirestore({
                teamId: team.teamId,
                questionId: q.questionId,
                code: item.code,
                status: item.status,
                accepted: Boolean(item.accepted),
                acceptedCode: item.acceptedCode || null,
                acceptedAtMs: item.acceptedAtMs || null,
                totalSubmissionAttempts: item.totalSubmissionAttempts ?? 0,
                passedTestCases: item.passedTestCases ?? 0,
                totalTestCases:
                  item.totalTestCases ?? q.submissionTestCases.length,
                failedTestCaseNumber: item.failedTestCaseNumber ?? null,
                expectedOutput: item.expectedOutput ?? null,
                actualOutput: item.actualOutput ?? null,
                executionError: item.executionError ?? null,
                isSubmission: Boolean(
                  item.lastSubmittedAtMs ||
                    (typeof item.passedTestCases === 'number' &&
                      item.passedTestCases > 0)
                ),
              });
            })
          );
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

        // Cancel any pending outdated autosave for this question
        if (firestoreSyncTimersRef.current[qId]) {
          clearTimeout(firestoreSyncTimersRef.current[qId]);
        }

        // Debounced cloud autosave (2.5s after typing stops) only if code changed
        if (lastSyncedCodeRef.current[qId] !== guardedCode) {
          const nextSeq = (syncSeqRef.current[qId] || 0) + 1;
          syncSeqRef.current[qId] = nextSeq;
          firestoreSyncTimersRef.current[qId] = setTimeout(() => {
            if (
              syncSeqRef.current[qId] !== nextSeq ||
              finalizingRef.current
            ) {
              return;
            }
            syncQuestionProgressToFirestore({
              teamId: team.teamId,
              questionId: qId,
              code: guardedCode,
              status: nextStatus,
              accepted: Boolean(prevItem.accepted),
              acceptedCode: prevItem.acceptedCode || null,
              acceptedAtMs: prevItem.acceptedAtMs || null,
              isSubmission: false,
            })
              .then(() => {
                if (syncSeqRef.current[qId] === nextSeq) {
                  lastSyncedCodeRef.current[qId] = guardedCode;
                }
              })
              .catch(() => {});
          }, 2500);
        }

        return {
          ...prev,
          [qId]: updatedItem,
        };
      });
    },
    [isLocked, team.teamId, user.uid]
  );

  const handleClearConsole = useCallback(() => {
    const qId = selectedQuestionRef.current;
    setConsoleOutputsByQ((prev) => ({
      ...prev,
      [qId]: null,
    }));
  }, []);

  const handleCollapseTestPanel = useCallback(() => {
    setTestPanelCollapsed(true);
  }, []);

  const handleRun = useCallback(async () => {
    if (isExecuting || isLocked) return;
    const q = getQuestionById(selectedQuestionRef.current);
    const codeSnapshot = progressMap[q.questionId].code;

    setIsExecuting(true);
    setExecutionMode('run');
    setTestPanelCollapsed(false);
    setActiveBottomTab('run');
    setMobileView('code');
    setConsoleOutputsByQ((prev) => ({
      ...prev,
      [q.questionId]: null,
    }));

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
      setConsoleOutputsByQ((prev) => ({
        ...prev,
        [q.questionId]: buildConsoleStateFromRun(res),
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
    setConsoleOutputsByQ((prev) => ({
      ...prev,
      [q.questionId]: null,
    }));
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
      setConsoleOutputsByQ((prev) => ({
        ...prev,
        [q.questionId]: buildConsoleStateFromSubmit(res),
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

      // Cancel any pending autosave so an older delayed request cannot overwrite this submission
      if (firestoreSyncTimersRef.current[q.questionId]) {
        clearTimeout(firestoreSyncTimersRef.current[q.questionId]);
        delete firestoreSyncTimersRef.current[q.questionId];
      }
      syncSeqRef.current[q.questionId] =
        (syncSeqRef.current[q.questionId] || 0) + 1;

      const isDuplicateUnchangedSubmit =
        lastSubmittedCodeRef.current[q.questionId] === codeSnapshot &&
        Boolean(prevItem.lastSubmittedAtMs);

      if (!isDuplicateUnchangedSubmit) {
        lastSubmittedCodeRef.current[q.questionId] = codeSnapshot;
        lastSyncedCodeRef.current[q.questionId] = codeSnapshot;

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
      }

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
        currentQuestion={currentQuestion}
        selectedQuestionId={selectedQuestionId}
        onSelectQuestion={setSelectedQuestionId}
        progressMap={progressMap}
        completedCount={completedCount}
        remainingMs={remainingMs}
        sessionStatus={session?.status || 'active'}
        runtimeStage={runtimeStage}
        descriptionOpen={descriptionOpen}
        onToggleDescription={() => setDescriptionOpen((o) => !o)}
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

      {/* Tablet/Mobile Top Question Bar + Editor/Tests Switcher */}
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
          <button
            type="button"
            onClick={() => setMobileView('tests')}
            className={`py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
              mobileView === 'tests'
                ? 'bg-[#0B0E14] text-white'
                : 'text-zinc-400'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5 text-orange-400" />
            Console &amp; Tests
          </button>
        </div>
      </div>

      {/* Main Two-Column IDE Workspace (Left: Code Editor, Right: Test Cases) */}
      <main
        ref={mainSplitRef}
        className="relative flex-1 min-w-0 min-h-0 flex flex-col lg:flex-row gap-2 p-2 overflow-hidden bg-[#050608]"
      >
        {/* LEFT COLUMN: Full-Height Monaco Code Compiler */}
        <section
          style={
            testPanelCollapsed
              ? undefined
              : { '--editor-w': `${editorWidthPct}%` }
          }
          className={`${
            mobileView === 'code' ? 'flex' : 'hidden'
          } lg:flex ${
            testPanelCollapsed
              ? 'lg:flex-1'
              : 'flex-1 lg:flex-none lg:w-[var(--editor-w)]'
          } min-w-0 min-h-0 flex-col overflow-hidden`}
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
        </section>

        {/* Draggable Vertical Divider */}
        {!testPanelCollapsed && (
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label="Resize compiler and test cases panels"
            aria-valuemin={32}
            aria-valuemax={76}
            aria-valuenow={Math.round(editorWidthPct)}
            onPointerDown={startDrag}
            onKeyDown={handleSeparatorKeyDown}
            title="Drag to resize editor and test cases"
            className="hidden lg:flex w-1.5 shrink-0 items-center justify-center rounded-full bg-transparent hover:bg-orange-400/30 focus:outline-none focus:bg-orange-400/30 transition-colors cursor-col-resize touch-none group"
          >
            <div className="w-0.5 h-10 rounded-full bg-white/15 group-hover:bg-orange-400 transition-colors" />
          </div>
        )}

        {/* RIGHT COLUMN: Top 50% Console + Bottom 50% Test Cases */}
        {testPanelCollapsed ? (
          <div className="hidden lg:flex flex-col items-center py-2.5 px-1.5 bg-[#0B0E14] border border-white/[0.08] rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setTestPanelCollapsed(false)}
              title="Expand console and test cases panel"
              aria-label="Expand console and test cases panel"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-orange-300 hover:bg-[#050608] transition-colors cursor-pointer"
            >
              <PanelRightOpen className="w-4 h-4" />
            </button>
            <span
              style={{ writingMode: 'vertical-rl' }}
              className="mt-3 text-[11px] font-semibold uppercase tracking-widest text-zinc-400 rotate-180 select-none"
            >
              Console &amp; Tests
            </span>
          </div>
        ) : (
          <section
            className={`${
              mobileView === 'tests' ? 'flex' : 'hidden'
            } lg:flex flex-1 min-w-0 min-h-0 flex-col overflow-hidden`}
          >
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              <ConsolePanel
                consoleState={consoleOutputsByQ[currentQuestion.questionId]}
                isExecuting={isExecuting}
                executionMode={executionMode}
                onClear={handleClearConsole}
                onToggleCollapse={handleCollapseTestPanel}
              />
            </div>

            <div
              aria-hidden="true"
              className="h-2 shrink-0 flex items-center justify-center"
            >
              <div className="w-12 h-0.5 rounded-full bg-white/10" />
            </div>

            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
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
              />
            </div>
          </section>
        )}
      </main>

      {/* Slide-out Question Description Overlay Drawer (overlays right side, never pushes compiler) */}
      <AnimatePresence>
        {descriptionOpen && (
          <div className="fixed inset-x-0 top-14 bottom-0 z-40 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setDescriptionOpen(false)}
              className="absolute inset-0 bg-black/55 backdrop-blur-[1px]"
              aria-hidden="true"
            />

            <motion.aside
              role="dialog"
              aria-label={`Question ${currentQuestion.number} description`}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              className="relative z-10 w-full max-w-[540px] h-full bg-[#0B0E14] border-l border-white/[0.1] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="h-11 shrink-0 px-4 border-b border-white/[0.08] flex items-center justify-between gap-2 bg-[#090C10]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-semibold text-orange-300 shrink-0">
                    Question {currentQuestion.number}
                  </span>
                  <span className="text-zinc-500">·</span>
                  <span className="text-xs font-medium text-[#F8F9FA] truncate">
                    {currentQuestion.title}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <StatusIcon status={currentProgress?.status} />
                  <button
                    type="button"
                    onClick={() => setDescriptionOpen(false)}
                    title="Close description"
                    aria-label="Close description"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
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
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <DifficultyPill difficulty={currentQuestion.difficulty} />
                      <span className="px-2 py-0.5 rounded bg-[#050608] border border-white/[0.08] text-[10px] font-medium text-zinc-400">
                        {currentQuestion.category}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-lg font-bold text-[#F8F9FA] tracking-tight leading-snug">
                        {currentQuestion.title}
                      </h2>
                      {descriptionParts.intro && (
                        <p className="mt-2.5 text-[13.5px] leading-relaxed text-zinc-300 whitespace-pre-line">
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
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
