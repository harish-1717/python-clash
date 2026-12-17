import {
  doc,
  getDoc,
  getDocs,
  collection,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db, PYTHON_CLASH_EVENT_ID } from './config';
import {
  COMPETITION_DURATION_MS,
  COMPETITION_DURATION_LABEL,
  toMillisSafe,
} from '../utils/timeUtils';
import { QUESTION_STATUS } from './progressService';

function getPendingFinalKey(teamId) {
  return `dexus:${PYTHON_CLASH_EVENT_ID}:pending-final:${teamId}`;
}

/**
 * Reads existing session & final report without creating a new session.
 */
export async function fetchExistingCompetitionState(teamId) {
  const sessionRef = doc(
    db,
    'events',
    PYTHON_CLASH_EVENT_ID,
    'sessions',
    teamId
  );
  const finalRef = doc(
    db,
    'events',
    PYTHON_CLASH_EVENT_ID,
    'finalSubmissions',
    teamId
  );

  const [sessionSnap, finalSnap] = await Promise.all([
    getDoc(sessionRef),
    getDoc(finalRef),
  ]);

  let session = null;
  if (sessionSnap.exists()) {
    const data = sessionSnap.data();
    const startedAtMs = toMillisSafe(data.startedAt) || Date.now();
    const deadlineAtMs =
      toMillisSafe(data.deadlineAt) || startedAtMs + COMPETITION_DURATION_MS;
    session = { ...data, startedAtMs, deadlineAtMs };
  }

  const finalReport = finalSnap.exists() ? finalSnap.data() : null;
  return { session, finalReport };
}

/**
 * Fetches all submission attempts for a team (used by ThankYouPage).
 */
export async function fetchTeamSubmissionAttempts(teamId) {
  const snap = await getDocs(
    query(
      collection(
        db,
        'events',
        PYTHON_CLASH_EVENT_ID,
        'submissions',
        teamId,
        'attempts'
      ),
      orderBy('clientSubmittedAt', 'asc')
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Atomically retrieves or creates the persistent competition session for a team.
 * The first entry establishes the official deadline (01:00:30); subsequent logins,
 * refreshes, or tab opens always reuse the existing deadline.
 */
export async function ensureCompetitionSession({ teamId, uid }) {
  const sessionRef = doc(
    db,
    'events',
    PYTHON_CLASH_EVENT_ID,
    'sessions',
    teamId
  );

  const sessionData = await runTransaction(db, async (tx) => {
    const snap = await tx.get(sessionRef);
    if (snap.exists()) {
      return snap.data();
    }

    const nowMs = Date.now();
    const deadlineMs = nowMs + COMPETITION_DURATION_MS;
    const created = {
      teamId,
      uid,
      startedAt: Timestamp.fromMillis(nowMs),
      deadlineAt: Timestamp.fromMillis(deadlineMs),
      createdAtServer: serverTimestamp(),
      status: 'active',
      finalizedAt: null,
      finalizationReason: null,
    };
    tx.set(sessionRef, created);
    return created;
  });

  const startedAtMs = toMillisSafe(sessionData.startedAt) || Date.now();
  const deadlineAtMs =
    toMillisSafe(sessionData.deadlineAt) ||
    startedAtMs + COMPETITION_DURATION_MS;

  return {
    ...sessionData,
    startedAtMs,
    deadlineAtMs,
  };
}

/**
 * Builds the comprehensive final submission report for events/python-clash/finalSubmissions/{teamId}.
 */
export function buildFinalReportData({
  team,
  uid,
  session,
  reason,
  questionProgressMap,
  questions,
}) {
  const nowMs = Date.now();
  const startedAtMs = session.startedAtMs || toMillisSafe(session.startedAt) || nowMs;
  const deadlineAtMs =
    session.deadlineAtMs ||
    toMillisSafe(session.deadlineAt) ||
    startedAtMs + COMPETITION_DURATION_MS;

  const effectiveEndMs =
    reason === 'time_expired' ? Math.min(nowMs, deadlineAtMs) : nowMs;
  const elapsedTimeMs = Math.max(0, effectiveEndMs - startedAtMs);

  const questionReports = questions.map((q) => {
    const prog = questionProgressMap[q.questionId] || {};
    const isAccepted = Boolean(
      prog.accepted || prog.status === QUESTION_STATUS.ACCEPTED
    );

    const officialCode = isAccepted
      ? prog.acceptedCode || prog.code || `${q.functionSignature}\n${q.starterBody}`
      : prog.code || `${q.functionSignature}\n${q.starterBody}`;

    const totalCases = q.submissionTestCases.length;
    const passedCases = isAccepted
      ? totalCases
      : typeof prog.passedTestCases === 'number'
        ? prog.passedTestCases
        : 0;
    const evaluatedCases = isAccepted
      ? totalCases
      : prog.failedTestCaseNumber
        ? Math.min(totalCases, passedCases + 1)
        : passedCases;

    return {
      questionId: q.questionId,
      questionTitle: q.title,
      difficulty: q.difficulty,
      finalCode: officialCode,
      status: isAccepted
        ? QUESTION_STATUS.ACCEPTED
        : prog.status || QUESTION_STATUS.NOT_EXECUTED,
      totalSubmissionAttempts: prog.totalSubmissionAttempts || 0,
      accepted: isAccepted,
      passedTestCases: passedCases,
      evaluatedTestCases: evaluatedCases,
      totalTestCases: totalCases,
      failedTestCaseNumber: isAccepted ? null : prog.failedTestCaseNumber ?? null,
      expectedOutput: isAccepted ? null : prog.expectedOutput ?? null,
      actualOutput: isAccepted ? null : prog.actualOutput ?? null,
      executionError: isAccepted ? null : prog.executionError ?? null,
      lastSubmittedAt: prog.lastSubmittedAtMs
        ? Timestamp.fromMillis(prog.lastSubmittedAtMs)
        : null,
      acceptedAt: prog.acceptedAtMs
        ? Timestamp.fromMillis(prog.acceptedAtMs)
        : null,
    };
  });

  const completedQuestions = questionReports.filter((r) => r.accepted).length;
  const submittedQuestions = questionReports.filter(
    (r) => (r.totalSubmissionAttempts || 0) > 0 || r.accepted
  ).length;
  const totalPassedTestCases = questionReports.reduce(
    (sum, r) => sum + (r.passedTestCases || 0),
    0
  );
  const totalEvaluatedTestCases = questionReports.reduce(
    (sum, r) => sum + (r.evaluatedTestCases || 0),
    0
  );
  const finalStatus = reason === 'all_accepted' ? 'accepted' : 'time_expired';

  return {
    // Team info
    teamId: team.teamId,
    teamName: team.teamName,
    email: team.email,
    college: team.college,
    programme: team.programme,
    uid,

    // All participants preserved individually
    participants: (team.participants || []).map((p) => ({
      participantId: p.participantId || '',
      name: p.name || '',
      mobile: p.mobile || '',
      individualProgramme: p.individualProgramme || '',
    })),

    // Competition info
    eventId: PYTHON_CLASH_EVENT_ID,
    eventName: team.eventName || 'PYTHON CLASH',
    startedAt: Timestamp.fromMillis(startedAtMs),
    deadlineAt: Timestamp.fromMillis(deadlineAtMs),
    clientFinalizedAt: Timestamp.fromMillis(nowMs),
    finalizedAt: serverTimestamp(),
    finalizationReason: reason,
    totalDuration: COMPETITION_DURATION_LABEL,
    totalDurationMs: COMPETITION_DURATION_MS,
    elapsedTimeMs,
    completedQuestions,
    submittedQuestions,
    totalQuestions: questions.length,
    totalPassedTestCases,
    totalEvaluatedTestCases,
    finalStatus,

    // Question-wise results (all 5)
    questions: questionReports,
  };
}

/**
 * Atomically finalizes the competition session and creates the final report.
 * Prevents duplicate finalization if the session is already finalized.
 * Falls back to localStorage pending queue if offline.
 */
export async function finalizeCompetitionAtomic({
  team,
  uid,
  session,
  reason,
  questionProgressMap,
  questions,
}) {
  const reportData = buildFinalReportData({
    team,
    uid,
    session,
    reason,
    questionProgressMap,
    questions,
  });

  const sessionRef = doc(
    db,
    'events',
    PYTHON_CLASH_EVENT_ID,
    'sessions',
    team.teamId
  );
  const finalRef = doc(
    db,
    'events',
    PYTHON_CLASH_EVENT_ID,
    'finalSubmissions',
    team.teamId
  );
  const judgeSubRef = doc(
    db,
    'events',
    PYTHON_CLASH_EVENT_ID,
    'judgeSubmissions',
    team.teamId
  );

  const judgeSafeSnapshot = {
    teamId: team.teamId,
    eventId: PYTHON_CLASH_EVENT_ID,
    finalStatus: reportData.finalStatus,
    finalizationReason: reason,
    questions: reportData.questions,
    updatedAt: serverTimestamp(),
  };

  try {
    const txResult = await runTransaction(db, async (tx) => {
      const [sessionSnap, finalSnap] = await Promise.all([
        tx.get(sessionRef),
        tx.get(finalRef),
      ]);

      if (finalSnap.exists()) {
        return {
          alreadyFinalized: true,
          finalReport: finalSnap.data(),
        };
      }

      if (sessionSnap.exists() && sessionSnap.data().status !== 'active') {
        return {
          alreadyFinalized: true,
          finalReport: reportData,
        };
      }

      tx.update(sessionRef, {
        status: reportData.finalStatus,
        finalizedAt: serverTimestamp(),
        finalizationReason: reason,
      });

      tx.set(finalRef, reportData);
      tx.set(judgeSubRef, judgeSafeSnapshot, { merge: true });
      return {
        alreadyFinalized: false,
        finalReport: {
          ...reportData,
          finalizedAt: reportData.clientFinalizedAt,
        },
      };
    });

    try {
      window.localStorage.removeItem(getPendingFinalKey(team.teamId));
    } catch {
      // ignore
    }

    return txResult;
  } catch (err) {
    // Store offline recovery snapshot so reconnect retries automatically
    try {
      window.localStorage.setItem(
        getPendingFinalKey(team.teamId),
        JSON.stringify({
          team,
          uid,
          session: {
            startedAtMs: session.startedAtMs,
            deadlineAtMs: session.deadlineAtMs,
          },
          reason,
          questionProgressMap,
          savedAtMs: Date.now(),
        })
      );
    } catch {
      // ignore
    }
    throw err;
  }
}

export function readPendingFinalization(teamId) {
  try {
    const raw = window.localStorage.getItem(getPendingFinalKey(teamId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
