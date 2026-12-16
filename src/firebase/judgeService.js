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
} from '../utils/judgeValidation';

export { validateScoreInput, validateWinnerSelection };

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

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists() && snap.data()?.finalized === true) {
      throw new Error(
        'Final winners have already been submitted and locked.'
      );
    }

    const resolvedName =
      judgeName || judgeUser.displayName || judgeUser.email || 'Admin';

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
      clientSubmittedAt: new Date().toISOString(),
    };

    tx.set(ref, payload);
    return payload;
  });
}
