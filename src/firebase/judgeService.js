import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, PYTHON_CLASH_EVENT_ID } from './config';
import { resolveTeamLot } from '../data/lotIdentities';
import {
  validateScoreInput,
  validateWinnerSelection,
  validateTwoWinnersSelection,
} from '../utils/judgeValidation';
import {
  calculateTeamEvaluationTotals,
  computeFifthQuestionCompletionMs,
  reconcileQuestionProgressForJudging,
  validateTeamEvaluationForFinal,
} from '../utils/judgeScoring';
import { toMillisSafe } from '../utils/timeUtils';
import { QUESTIONS } from '../data/questions';
import { buildDexusEventResultsPayload } from '../utils/dexusPoints';

export {
  validateScoreInput,
  validateWinnerSelection,
  validateTwoWinnersSelection,
};

export const DEFAULT_JUDGE_CONFIG = {
  maxScore: 100,
  allowIncompleteScoring: false,
  allowJudgeScoreEdit: true,
  configured: false,
};

/**
 * Syncs a privacy-safe roster (teamId + teamName ONLY) for judge scoring.
 */
export async function syncJudgeRosterFromTeams(teams, adminUser) {
  if (!Array.isArray(teams) || teams.length === 0) return 0;
  const batch = writeBatch(db);
  let count = 0;

  for (const t of teams) {
    const teamId = t.teamId || t.id;
    const teamName = t.teamName || teamId;
    if (!teamId) continue;

    const ref = doc(
      db,
      'events',
      PYTHON_CLASH_EVENT_ID,
      'judgeRoster',
      teamId
    );
    batch.set(
      ref,
      {
        teamId,
        teamName,
        lot: resolveTeamLot(t),
        college: t.college || '',
        programme: t.programme || '',
        updatedAt: serverTimestamp(),
        syncedByUid: adminUser?.uid || null,
      },
      { merge: true }
    );
    count += 1;
  }

  if (count > 0) {
    await batch.commit();
  }
  return count;
}

export async function fetchJudgeConfig() {
  try {
    const ref = doc(
      db,
      'events',
      PYTHON_CLASH_EVENT_ID,
      'judgeConfig',
      'settings'
    );
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return { ...DEFAULT_JUDGE_CONFIG };
    }
    const data = snap.data();
    return {
      maxScore:
        typeof data.maxScore === 'number' && data.maxScore > 0
          ? data.maxScore
          : 100,
      allowIncompleteScoring: Boolean(data.allowIncompleteScoring),
      allowJudgeScoreEdit: data.allowJudgeScoreEdit !== false,
      configured: true,
      updatedAt: data.updatedAt || null,
    };
  } catch {
    return { ...DEFAULT_JUDGE_CONFIG };
  }
}

export async function saveJudgeConfig({
  maxScore,
  allowIncompleteScoring,
  allowJudgeScoreEdit,
  adminUser,
}) {
  const parsedMax = Number(maxScore);
  if (!Number.isFinite(parsedMax) || parsedMax <= 0) {
    throw new Error('Maximum score must be a positive number.');
  }

  const ref = doc(
    db,
    'events',
    PYTHON_CLASH_EVENT_ID,
    'judgeConfig',
    'settings'
  );
  await setDoc(
    ref,
    {
      maxScore: parsedMax,
      allowIncompleteScoring: Boolean(allowIncompleteScoring),
      allowJudgeScoreEdit: Boolean(allowJudgeScoreEdit),
      updatedAt: serverTimestamp(),
      updatedByUid: adminUser?.uid || null,
      updatedByEmail: adminUser?.email || null,
    },
    { merge: true }
  );
}

/**
 * Fetches the privacy-safe judge roster (teamId + teamName only).
 * Returns [] cleanly if empty or not yet created.
 */
export async function fetchJudgeRoster() {
  try {
    const colRef = collection(
      db,
      'events',
      PYTHON_CLASH_EVENT_ID,
      'judgeRoster'
    );
    const snap = await getDocs(colRef);
    return snap.docs
      .map((d) => ({
        teamId: d.data().teamId || d.id,
        teamName: d.data().teamName || d.id,
        lot: d.data().lot || d.data().teamName || d.id,
        college: d.data().college || '',
        programme: d.data().programme || '',
      }))
      .sort((a, b) => a.teamName.localeCompare(b.teamName));
  } catch (err) {
    if (err?.code === 'permission-denied') {
      throw new Error(
        'Permission denied reading judgeRoster. Ensure updated firestore.rules are published in Firebase Console.'
      );
    }
    return [];
  }
}

/**
 * Fetches only the signed-in judge/admin's own score records.
 * Returns {} cleanly when no scores exist yet.
 */
export async function fetchJudgeOwnScores(judgeUid) {
  if (!judgeUid) return {};
  try {
    const q = query(
      collection(db, 'events', PYTHON_CLASH_EVENT_ID, 'judgeScores'),
      where('judgeUid', '==', judgeUid)
    );
    const snap = await getDocs(q);
    const map = {};
    snap.docs.forEach((d) => {
      const data = d.data();
      map[data.teamId] = { id: d.id, ...data };
    });
    return map;
  } catch {
    return {};
  }
}

/**
 * Admin-only fetch of all judge score records across all judges.
 * Returns [] cleanly when no scores exist yet.
 */
export async function fetchAllJudgeScores() {
  try {
    const colRef = collection(
      db,
      'events',
      PYTHON_CLASH_EVENT_ID,
      'judgeScores'
    );
    const snap = await getDocs(colRef);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    return [];
  }
}

/**
 * Atomically saves or updates a judge's score for a single team, preserving audit history.
 */
export async function saveJudgeScore({
  judgeUser,
  judgeName,
  teamId,
  teamName,
  score,
  maxScore,
  allowJudgeScoreEdit,
  isAdmin,
}) {
  const validation = validateScoreInput(score, maxScore);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const docId = `${judgeUser.uid}_${teamId}`;
  const scoreRef = doc(
    db,
    'events',
    PYTHON_CLASH_EVENT_ID,
    'judgeScores',
    docId
  );

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(scoreRef);
    const nowIso = new Date().toISOString();
    const resolvedName =
      judgeName || judgeUser.displayName || judgeUser.email || 'Admin';

    if (!snap.exists()) {
      const payload = {
        eventId: PYTHON_CLASH_EVENT_ID,
        teamId,
        teamName,
        judgeUid: judgeUser.uid,
        judgeName: resolvedName,
        judgeEmail: judgeUser.email || '',
        score: validation.value,
        originalScore: validation.value,
        edited: false,
        history: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        clientUpdatedAt: nowIso,
      };
      tx.set(scoreRef, payload);
      return { created: true, updated: false, score: validation.value };
    }

    const existing = snap.data();
    if (!isAdmin && !allowJudgeScoreEdit) {
      throw new Error(
        'Editing an already submitted score is disabled by the administrator.'
      );
    }

    const prevHistory = Array.isArray(existing.history) ? existing.history : [];
    const nextHistory = [
      ...prevHistory,
      {
        previousScore: existing.score,
        newScore: validation.value,
        updatedAt: nowIso,
        updatedByUid: judgeUser.uid,
        updatedByName: resolvedName,
      },
    ];

    tx.update(scoreRef, {
      teamName,
      judgeName: resolvedName,
      score: validation.value,
      edited: true,
      history: nextHistory,
      updatedAt: serverTimestamp(),
      clientUpdatedAt: nowIso,
    });

    return { created: false, updated: true, score: validation.value };
  });
}

export async function fetchFinalWinners() {
  try {
    const ref = doc(
      db,
      'events',
      PYTHON_CLASH_EVENT_ID,
      'finalWinners',
      'official'
    );
    const snap = await getDoc(ref);
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  } catch {
    return null;
  }
}

/**
 * Admin-only fetch of the event's overall DEXUS competition points record.
 * Returns null for non-admins (enforced by Firestore Security Rules) or if not yet finalized.
 */
export async function fetchDexusEventResults(eventId = PYTHON_CLASH_EVENT_ID) {
  try {
    const ref = doc(db, 'dexusEventResults', eventId);
    const snap = await getDoc(ref);
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  } catch {
    return null;
  }
}

/**
 * Atomically finalizes First, Second, and Third place winners in Firestore.
 * Prevents duplicate or partial winner submissions.
 */
export async function submitFinalWinnersAtomic({
  judgeUser,
  judgeName,
  firstPlace,
  secondPlace,
  thirdPlace,
}) {
  const check = validateWinnerSelection({
    firstPlaceId: firstPlace?.teamId,
    secondPlaceId: secondPlace?.teamId,
    thirdPlaceId: thirdPlace?.teamId,
  });
  if (!check.valid) {
    throw new Error(check.error);
  }

  const ref = doc(
    db,
    'events',
    PYTHON_CLASH_EVENT_ID,
    'finalWinners',
    'official'
  );
  const eventResultsRef = doc(db, 'dexusEventResults', PYTHON_CLASH_EVENT_ID);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists() && snap.data()?.finalized === true) {
      throw new Error(
        'Final winners have already been submitted and locked.'
      );
    }

    const resolvedName =
      judgeName || judgeUser.displayName || judgeUser.email || 'Admin';
    const nowIso = new Date().toISOString();

    const payload = {
      eventId: PYTHON_CLASH_EVENT_ID,
      finalized: true,
      judgeUid: judgeUser.uid,
      judgeName: resolvedName,
      judgeEmail: judgeUser.email || '',
      firstPlace: {
        teamId: firstPlace.teamId,
        teamName: firstPlace.teamName,
        lot: resolveTeamLot(firstPlace),
        score: firstPlace.score,
      },
      secondPlace: {
        teamId: secondPlace.teamId,
        teamName: secondPlace.teamName,
        lot: resolveTeamLot(secondPlace),
        score: secondPlace.score,
      },
      thirdPlace: {
        teamId: thirdPlace.teamId,
        teamName: thirdPlace.teamName,
        lot: resolveTeamLot(thirdPlace),
        score: thirdPlace.score,
      },
      submittedAt: serverTimestamp(),
      clientSubmittedAt: nowIso,
    };

    const dexusResultsPayload = buildDexusEventResultsPayload({
      eventId: PYTHON_CLASH_EVENT_ID,
      firstPlace,
      secondPlace,
      judgeUser,
      judgeName: resolvedName,
      clientAwardedAt: nowIso,
    });

    tx.set(ref, payload);
    tx.set(eventResultsRef, {
      ...dexusResultsPayload,
      awardedAt: serverTimestamp(),
    });
    return payload;
  });
}

/**
 * Fetches verified per-question progress (code + test counts + acceptedAt) and session
 * for a single team (contains zero participant PII).
 */
export async function fetchTeamProgressForJudging(teamId, { isAdmin = false } = {}) {
  if (!teamId) {
    return {
      progressByQ: {},
      session: null,
      timeExpired: false,
      allFiveCompleted: false,
      fifthCompletionAtMs: null,
      acceptedCount: 0,
    };
  }

  const [progressSnap, attemptsSnap, sessionSnap, judgeSubSnap, finalSubSnap] =
    await Promise.all([
      getDocs(
        collection(
          db,
          'teams',
          teamId,
          'events',
          PYTHON_CLASH_EVENT_ID,
          'progress'
        )
      ),
      getDocs(
        collection(
          db,
          'events',
          PYTHON_CLASH_EVENT_ID,
          'submissions',
          teamId,
          'attempts'
        )
      ).catch((err) => {
        if (err?.code === 'permission-denied') throw err;
        return { docs: [] };
      }),
      getDoc(
        doc(db, 'events', PYTHON_CLASH_EVENT_ID, 'sessions', teamId)
      ).catch(() => null),
      getDoc(
        doc(db, 'events', PYTHON_CLASH_EVENT_ID, 'judgeSubmissions', teamId)
      ).catch(() => null),
      isAdmin
        ? getDoc(
            doc(db, 'events', PYTHON_CLASH_EVENT_ID, 'finalSubmissions', teamId)
          ).catch(() => null)
        : Promise.resolve(null),
    ]);

  const rawByQ = {};
  (progressSnap?.docs || []).forEach((d) => {
    rawByQ[d.id] = d.data();
  });

  const attemptsByQ = {};
  (attemptsSnap?.docs || []).forEach((d) => {
    const data = d.data();
    const qId = data.questionId;
    if (!qId) return;
    if (!attemptsByQ[qId]) attemptsByQ[qId] = [];
    attemptsByQ[qId].push(data);
  });

  const finalReportData =
    (finalSubSnap && finalSubSnap.exists() ? finalSubSnap.data() : null) ||
    (judgeSubSnap && judgeSubSnap.exists() ? judgeSubSnap.data() : null);

  const finalReportByQ = {};
  if (Array.isArray(finalReportData?.questions)) {
    for (const fq of finalReportData.questions) {
      if (fq?.questionId) finalReportByQ[fq.questionId] = fq;
    }
  }

  const sessionData =
    sessionSnap && sessionSnap.exists() ? sessionSnap.data() : null;
  const deadlineAtMs = sessionData ? toMillisSafe(sessionData.deadlineAt) : null;
  const sessionTimeExpired = Boolean(
    (sessionData &&
      (sessionData.status === 'time_expired' ||
        sessionData.finalizationReason === 'time_expired' ||
        (sessionData.status === 'active' &&
          deadlineAtMs !== null &&
          Date.now() >= deadlineAtMs))) ||
      finalReportData?.finalStatus === 'time_expired' ||
      finalReportData?.finalizationReason === 'time_expired'
  );

  const progressByQ = {};
  let acceptedCount = 0;

  for (const q of QUESTIONS) {
    const reconciled = reconcileQuestionProgressForJudging({
      question: q,
      progressDoc: rawByQ[q.questionId] || {},
      attemptsForQ: attemptsByQ[q.questionId] || [],
      finalReportQ: finalReportByQ[q.questionId] || null,
      sessionTimeExpired,
      toMillis: toMillisSafe,
    });
    if (reconciled.accepted) acceptedCount += 1;
    progressByQ[q.questionId] = reconciled;
  }

  const { allFiveCompleted, fifthCompletionAtMs } =
    computeFifthQuestionCompletionMs(progressByQ);

  return {
    progressByQ,
    session: sessionData
      ? {
          ...sessionData,
          startedAtMs: toMillisSafe(sessionData.startedAt),
          deadlineAtMs,
          finalizedAtMs: toMillisSafe(sessionData.finalizedAt),
        }
      : null,
    timeExpired: sessionTimeExpired,
    allFiveCompleted,
    fifthCompletionAtMs,
    acceptedCount,
  };
}

/**
 * Fetches verified progress for all registered teams in parallel.
 */
export async function fetchAllTeamsProgressForJudging(
  teams = [],
  { isAdmin = false } = {}
) {
  const map = {};
  await Promise.all(
    teams.map(async (t) => {
      const teamId = t.teamId || t.id;
      if (!teamId) return;
      try {
        map[teamId] = await fetchTeamProgressForJudging(teamId, { isAdmin });
      } catch (err) {
        if (err?.code === 'permission-denied') {
          throw new Error(
            'Permission denied reading team submissions/progress. Please publish the updated firestore.rules in Firebase Console.'
          );
        }
        map[teamId] = {
          progressByQ: {},
          session: null,
          timeExpired: false,
          allFiveCompleted: false,
          fifthCompletionAtMs: null,
          acceptedCount: 0,
        };
      }
    })
  );
  return map;
}

/**
 * Fetches canonical per-team judge evaluations mapped by teamId.
 */
export async function fetchAllJudgeEvaluationsByTeam() {
  try {
    const snap = await getDocs(
      collection(db, 'events', PYTHON_CLASH_EVENT_ID, 'judgeScores')
    );
    const byTeam = {};
    snap.docs.forEach((d) => {
      const data = { id: d.id, ...d.data() };
      const tId = data.teamId || d.id;
      const existing = byTeam[tId];
      // Prefer canonical docId === teamId or newer clientUpdatedAt
      if (
        !existing ||
        d.id === tId ||
        (data.clientUpdatedAt || '') > (existing.clientUpdatedAt || '')
      ) {
        byTeam[tId] = data;
      }
    });
    return byTeam;
  } catch {
    return {};
  }
}

/**
 * Saves a draft or finalized 100-mark evaluation for a team in events/python-clash/judgeScores/{teamId}.
 */
export async function saveTeamEvaluation({
  judgeUser,
  judgeName,
  team,
  evaluation,
  questionProgressByQ,
  mode = 'draft',
  isAdmin = false,
  allowJudgeScoreEdit = true,
}) {
  const teamId = team?.teamId || team?.id;
  const teamName = team?.teamName || teamId;
  if (!teamId) throw new Error('Missing team identifier.');

  if (mode === 'final') {
    const check = validateTeamEvaluationForFinal(evaluation);
    if (!check.valid) {
      throw new Error(check.error);
    }
  }

  const totals = calculateTeamEvaluationTotals(evaluation, questionProgressByQ);
  const { allFiveCompleted, fifthCompletionAtMs } =
    computeFifthQuestionCompletionMs(questionProgressByQ);

  const scoreRef = doc(
    db,
    'events',
    PYTHON_CLASH_EVENT_ID,
    'judgeScores',
    teamId
  );
  const winnersRef = doc(
    db,
    'events',
    PYTHON_CLASH_EVENT_ID,
    'finalWinners',
    'official'
  );

  return runTransaction(db, async (tx) => {
    const [scoreSnap, winnersSnap] = await Promise.all([
      tx.get(scoreRef),
      tx.get(winnersRef),
    ]);

    if (winnersSnap.exists() && winnersSnap.data()?.finalized === true) {
      throw new Error(
        'Winners have already been confirmed. Finalized scores are locked.'
      );
    }

    const nowIso = new Date().toISOString();
    const resolvedName =
      judgeName || judgeUser.displayName || judgeUser.email || 'Judge';
    const nextStatus = mode === 'final' ? 'completed' : 'in_progress';

    const payloadCore = {
      eventId: PYTHON_CLASH_EVENT_ID,
      teamId,
      teamName,
      lot: resolveTeamLot(team),
      college: team?.college || '',
      scoringStatus: nextStatus,
      score: totals.finalScore,
      testCaseTotal: totals.testCaseTotal,
      timeComplexityTotal: totals.timeComplexityTotal,
      spaceComplexityTotal: totals.spaceComplexityTotal,
      explanationTotal: totals.explanationTotal,
      explanationBreakdown: totals.explanationBreakdown,
      perQuestion: totals.perQuestion,
      questionEvaluations: evaluation.questionEvaluations,
      explanation: evaluation.explanation,
      allFiveCompleted,
      fifthCompletionAtMs,
      lastEditedByUid: judgeUser.uid,
      lastEditedByName: resolvedName,
      lastEditedByEmail: judgeUser.email || '',
      updatedAt: serverTimestamp(),
      clientUpdatedAt: nowIso,
    };

    if (!scoreSnap.exists()) {
      const created = {
        ...payloadCore,
        judgeUid: judgeUser.uid,
        judgeName: resolvedName,
        judgeEmail: judgeUser.email || '',
        finalizedByUid: mode === 'final' ? judgeUser.uid : null,
        finalizedByName: mode === 'final' ? resolvedName : null,
        finalizedAt: mode === 'final' ? nowIso : null,
        edited: false,
        history: [
          {
            action: mode === 'final' ? 'finalized' : 'draft_saved',
            score: totals.finalScore,
            updatedAt: nowIso,
            updatedByUid: judgeUser.uid,
            updatedByName: resolvedName,
          },
        ],
        createdAt: serverTimestamp(),
      };
      tx.set(scoreRef, created);
      return created;
    }

    const existing = scoreSnap.data();
    if (
      existing.scoringStatus === 'completed' &&
      !isAdmin &&
      !allowJudgeScoreEdit
    ) {
      throw new Error(
        'Editing an already finalized score is disabled by the administrator.'
      );
    }

    const prevHistory = Array.isArray(existing.history) ? existing.history : [];
    const nextHistory = [
      ...prevHistory,
      {
        action: mode === 'final' ? 'finalized' : 'draft_updated',
        previousScore: existing.score ?? null,
        score: totals.finalScore,
        updatedAt: nowIso,
        updatedByUid: judgeUser.uid,
        updatedByName: resolvedName,
      },
    ];

    const updated = {
      ...payloadCore,
      judgeUid: existing.judgeUid || judgeUser.uid,
      judgeName: existing.judgeName || resolvedName,
      judgeEmail: existing.judgeEmail || judgeUser.email || '',
      finalizedByUid:
        mode === 'final' ? judgeUser.uid : existing.finalizedByUid || null,
      finalizedByName:
        mode === 'final' ? resolvedName : existing.finalizedByName || null,
      finalizedAt:
        mode === 'final' ? nowIso : existing.finalizedAt || null,
      edited: true,
      history: nextHistory,
    };

    tx.update(scoreRef, updated);
    return updated;
  });
}

/**
 * Atomically publishes First and Second Place winners in Firestore.
 */
export async function submitTwoWinnersAtomic({
  judgeUser,
  judgeName,
  firstPlace,
  secondPlace,
  automaticTop2 = [],
  overrodeAutoRank = false,
  tieBreakerNote = '',
}) {
  const check = validateTwoWinnersSelection({
    firstPlaceId: firstPlace?.teamId,
    secondPlaceId: secondPlace?.teamId,
  });
  if (!check.valid) {
    throw new Error(check.error);
  }

  const ref = doc(
    db,
    'events',
    PYTHON_CLASH_EVENT_ID,
    'finalWinners',
    'official'
  );
  const eventResultsRef = doc(db, 'dexusEventResults', PYTHON_CLASH_EVENT_ID);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists() && snap.data()?.finalized === true) {
      throw new Error(
        'Final winners have already been submitted and locked.'
      );
    }

    const resolvedName =
      judgeName || judgeUser.displayName || judgeUser.email || 'Judge';
    const nowIso = new Date().toISOString();

    const payload = {
      eventId: PYTHON_CLASH_EVENT_ID,
      finalized: true,
      judgeUid: judgeUser.uid,
      judgeName: resolvedName,
      judgeEmail: judgeUser.email || '',
      firstPlace: {
        teamId: firstPlace.teamId,
        teamName: firstPlace.teamName,
        lot: resolveTeamLot(firstPlace),
        college: firstPlace.college || '',
        score: firstPlace.totalScore ?? firstPlace.score ?? 0,
        fifthCompletionAtMs: firstPlace.fifthCompletionAtMs ?? null,
        rank: firstPlace.rank ?? 1,
      },
      secondPlace: {
        teamId: secondPlace.teamId,
        teamName: secondPlace.teamName,
        lot: resolveTeamLot(secondPlace),
        college: secondPlace.college || '',
        score: secondPlace.totalScore ?? secondPlace.score ?? 0,
        fifthCompletionAtMs: secondPlace.fifthCompletionAtMs ?? null,
        rank: secondPlace.rank ?? 2,
      },
      automaticTop2,
      overrodeAutoRank: Boolean(overrodeAutoRank),
      tieBreakerNote: String(tieBreakerNote || '').trim(),
      submittedAt: serverTimestamp(),
      clientSubmittedAt: nowIso,
    };

    const dexusResultsPayload = buildDexusEventResultsPayload({
      eventId: PYTHON_CLASH_EVENT_ID,
      firstPlace,
      secondPlace,
      judgeUser,
      judgeName: resolvedName,
      clientAwardedAt: nowIso,
    });

    tx.set(ref, payload);
    tx.set(eventResultsRef, {
      ...dexusResultsPayload,
      awardedAt: serverTimestamp(),
    });
    return payload;
  });
}
