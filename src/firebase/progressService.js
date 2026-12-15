import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db, PYTHON_CLASH_EVENT_ID } from './config';
import { toMillisSafe } from '../utils/timeUtils';

export const QUESTION_STATUS = {
  NOT_ATTEMPTED: 'NOT ATTEMPTED',
  ATTEMPTED: 'ATTEMPTED',
  RUNNING: 'RUNNING',
  ACCEPTED: 'ACCEPTED',
  WRONG_ANSWER: 'WRONG ANSWER',
  RUNTIME_ERROR: 'RUNTIME ERROR',
  NOT_EXECUTED: 'NOT EXECUTED',
};

function getLocalStorageKey(uid, questionId) {
  return `dexus:${PYTHON_CLASH_EVENT_ID}:${uid}:${questionId}`;
}

export function readLocalQuestionState(uid, questionId) {
  if (!uid || !questionId) return null;
  try {
    const raw = window.localStorage.getItem(getLocalStorageKey(uid, questionId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function writeLocalQuestionState(uid, questionId, state) {
  if (!uid || !questionId) return;
  try {
    window.localStorage.setItem(
      getLocalStorageKey(uid, questionId),
      JSON.stringify({
        questionId,
        code: state.code,
        status: state.status,
        accepted: Boolean(state.accepted),
        acceptedCode: state.acceptedCode || null,
        acceptedAtMs: state.acceptedAtMs || null,
        totalSubmissionAttempts: state.totalSubmissionAttempts || 0,
        passedTestCases: state.passedTestCases ?? 0,
        totalTestCases: state.totalTestCases ?? 0,
        failedTestCaseNumber: state.failedTestCaseNumber ?? null,
        expectedOutput: state.expectedOutput ?? null,
        actualOutput: state.actualOutput ?? null,
        executionError: state.executionError ?? null,
        lastSubmittedAtMs: state.lastSubmittedAtMs || null,
        updatedAtMs: state.updatedAtMs || Date.now(),
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Loads all 5 questions' saved progress for the authenticated team,
 * reconciling Firestore and UID-scoped localStorage safely.
 */
export async function loadAllQuestionProgress({ teamId, uid, questions }) {
  const result = {};

  await Promise.all(
    questions.map(async (q) => {
      const localState = readLocalQuestionState(uid, q.questionId);
      let remoteState = null;

      try {
        const progressRef = doc(
          db,
          'teams',
          teamId,
          'events',
          PYTHON_CLASH_EVENT_ID,
          'progress',
          q.questionId
        );
        const snap = await getDoc(progressRef);
        if (snap.exists()) {
          const data = snap.data();
          remoteState = {
            questionId: q.questionId,
            code: typeof data.code === 'string' ? data.code : null,
            status: data.status || QUESTION_STATUS.NOT_ATTEMPTED,
            accepted: Boolean(
              data.accepted || data.status === QUESTION_STATUS.ACCEPTED
            ),
            acceptedCode: data.acceptedCode || null,
            acceptedAtMs: toMillisSafe(data.acceptedAt),
            totalSubmissionAttempts: data.totalSubmissionAttempts || 0,
            passedTestCases: data.passedTestCases ?? 0,
            totalTestCases: data.totalTestCases ?? q.submissionTestCases.length,
            failedTestCaseNumber: data.failedTestCaseNumber ?? null,
            expectedOutput: data.expectedOutput ?? null,
            actualOutput: data.actualOutput ?? null,
            executionError: data.executionError ?? null,
            lastSubmittedAtMs: toMillisSafe(data.lastSubmittedAt),
            updatedAtMs: toMillisSafe(data.updatedAt) || 0,
          };
        }
      } catch {
        // Offline or network error falls back cleanly to localStorage
      }

      const defaultCode = `${q.functionSignature}\n${q.starterBody}`;
      let chosen = {
        questionId: q.questionId,
        code: defaultCode,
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

      if (remoteState && localState) {
        const useLocal =
          (localState.updatedAtMs || 0) >= (remoteState.updatedAtMs || 0);
        const primary = useLocal ? localState : remoteState;
        const secondary = useLocal ? remoteState : localState;

        const isAccepted = Boolean(remoteState.accepted || localState.accepted);
        chosen = {
          ...chosen,
          ...primary,
          code: primary.code ?? secondary.code ?? defaultCode,
          accepted: isAccepted,
          status: isAccepted
            ? QUESTION_STATUS.ACCEPTED
            : primary.status || QUESTION_STATUS.NOT_ATTEMPTED,
          acceptedCode:
            remoteState.acceptedCode || localState.acceptedCode || null,
          acceptedAtMs:
            remoteState.acceptedAtMs || localState.acceptedAtMs || null,
          totalSubmissionAttempts: Math.max(
            remoteState.totalSubmissionAttempts || 0,
            localState.totalSubmissionAttempts || 0
          ),
          updatedAtMs: Math.max(
            remoteState.updatedAtMs || 0,
            localState.updatedAtMs || 0
          ),
        };
      } else if (remoteState) {
        chosen = {
          ...chosen,
          ...remoteState,
          code: remoteState.code ?? defaultCode,
        };
      } else if (localState) {
        chosen = {
          ...chosen,
          ...localState,
          code: localState.code ?? defaultCode,
        };
      }

      if (chosen.status === QUESTION_STATUS.RUNNING) {
        chosen.status = chosen.accepted
          ? QUESTION_STATUS.ACCEPTED
          : QUESTION_STATUS.ATTEMPTED;
      }

      // Discard stale saved code from older question definitions that lack the current signature
      const hasCurrentSignature =
        typeof chosen.code === 'string' &&
        chosen.code.split('\n').some((l) => l === q.functionSignature.trimEnd());
      if (!hasCurrentSignature) {
        chosen.code = defaultCode;
        chosen.status = QUESTION_STATUS.NOT_ATTEMPTED;
        chosen.accepted = false;
        chosen.acceptedCode = null;
        chosen.acceptedAtMs = null;
      }

      result[q.questionId] = chosen;
      writeLocalQuestionState(uid, q.questionId, chosen);
    })
  );

  return result;
}

/**
 * Persists a single question's latest code and status to Firestore.
 * Never downgrades an already accepted question.
 */
export async function syncQuestionProgressToFirestore({
  teamId,
  questionId,
  code,
  status,
  accepted = false,
  acceptedCode = null,
  acceptedAtMs = null,
  totalSubmissionAttempts = null,
  passedTestCases = null,
  totalTestCases = null,
  failedTestCaseNumber = null,
  expectedOutput = null,
  actualOutput = null,
  executionError = null,
  isSubmission = false,
}) {
  if (!teamId || !questionId) return;

  const progressRef = doc(
    db,
    'teams',
    teamId,
    'events',
    PYTHON_CLASH_EVENT_ID,
    'progress',
    questionId
  );

  const safeStatus = accepted
    ? QUESTION_STATUS.ACCEPTED
    : status === QUESTION_STATUS.RUNNING
      ? QUESTION_STATUS.ATTEMPTED
      : status;

  const payload = {
    questionId,
    code,
    status: safeStatus,
    accepted: Boolean(accepted),
    updatedAt: serverTimestamp(),
  };

  if (accepted) {
    if (acceptedCode) payload.acceptedCode = acceptedCode;
    payload.acceptedAt = acceptedAtMs
      ? Timestamp.fromMillis(acceptedAtMs)
      : serverTimestamp();
  }

  if (isSubmission) {
    payload.lastSubmittedAt = serverTimestamp();
    if (typeof totalSubmissionAttempts === 'number') {
      payload.totalSubmissionAttempts = totalSubmissionAttempts;
    }
    if (typeof passedTestCases === 'number') {
      payload.passedTestCases = passedTestCases;
    }
    if (typeof totalTestCases === 'number') {
      payload.totalTestCases = totalTestCases;
    }
    payload.failedTestCaseNumber = failedTestCaseNumber ?? null;
    payload.expectedOutput = expectedOutput ?? null;
    payload.actualOutput = actualOutput ?? null;
    payload.executionError = executionError ?? null;
  }

  await setDoc(progressRef, payload, { merge: true });
}

/**
 * Records every submission attempt (both accepted and failed) in
 * events/python-clash/submissions/{teamId}/attempts/{attemptId}.
 */
export async function saveSubmissionAttempt({
  team,
  uid,
  question,
  submittedCode,
  result,
  attemptNumber,
}) {
  const nowMs = Date.now();
  const attemptId = `${nowMs}_${Math.random().toString(36).slice(2, 8)}`;

  const status = result.accepted ? QUESTION_STATUS.ACCEPTED : result.status;
  const failedDetail = result.failureDetail || null;

  const attemptPayload = {
    attemptId,
    attemptNumber,
    teamId: team.teamId,
    teamName: team.teamName,
    eventId: PYTHON_CLASH_EVENT_ID,
    uid,
    questionId: question.questionId,
    questionTitle: question.title,
    difficulty: question.difficulty,
    submittedCode,
    status,
    submissionStatus: status,
    accepted: Boolean(result.accepted),
    passedTestCases: result.passedTestCases,
    totalTestCases: result.totalTestCases,
    failedTestCaseNumber: result.failedCaseNumber ?? null,
    expectedOutput: failedDetail ? failedDetail.expectedDisplay : null,
    actualOutput: failedDetail ? failedDetail.actualDisplay : null,
    executionError: failedDetail ? failedDetail.error || null : null,
    clientSubmittedAt: Timestamp.fromMillis(nowMs),
    submittedAt: serverTimestamp(),
  };

  const attemptRef = doc(
    db,
    'events',
    PYTHON_CLASH_EVENT_ID,
    'submissions',
    team.teamId,
    'attempts',
    attemptId
  );

  const rootSubmissionRef = doc(
    db,
    'events',
    PYTHON_CLASH_EVENT_ID,
    'submissions',
    uid
  );

  await Promise.all([
    setDoc(attemptRef, attemptPayload),
    setDoc(
      rootSubmissionRef,
      {
        teamId: team.teamId,
        teamName: team.teamName,
        eventId: PYTHON_CLASH_EVENT_ID,
        uid,
        questionId: question.questionId,
        questionTitle: question.title,
        submittedCode,
        status,
        passedTestCases: result.passedTestCases,
        totalTestCases: result.totalTestCases,
        submittedAt: serverTimestamp(),
      },
      { merge: true }
    ),
  ]);

  return { attemptId, clientSubmittedAtMs: nowMs };
}
