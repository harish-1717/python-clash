import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { auth, db, PYTHON_CLASH_EVENT_ID } from './config';

/**
 * Resolves whether an authenticated Firebase UID is an active admin or judge.
 * Supports:
 *   - admins/{uid} with active == true (role: 'admin' | 'judge', defaults to 'admin')
 *   - judges/{uid} with active == true (role: 'judge')
 * Never creates an admin or judge document automatically.
 */
export async function resolvePortalRole(uid) {
  if (!uid) {
    return {
      authorized: false,
      role: null,
      allowJudgeAccess: false,
      name: null,
    };
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    if (adminSnap.exists() && adminSnap.data()?.active === true) {
      const data = adminSnap.data();
      const role = data.role === 'judge' ? 'judge' : 'admin';
      const allowJudgeAccess =
        role === 'judge' || data.allowJudgeAccess !== false;
      return {
        authorized: true,
        role,
        allowJudgeAccess,
        name: data.name || data.displayName || null,
      };
    }

    const judgeSnap = await getDoc(doc(db, 'judges', uid));
    if (judgeSnap.exists() && judgeSnap.data()?.active === true) {
      const data = judgeSnap.data();
      return {
        authorized: true,
        role: 'judge',
        allowJudgeAccess: true,
        name: data.name || data.displayName || null,
      };
    }

    return {
      authorized: false,
      role: null,
      allowJudgeAccess: false,
      name: null,
    };
  } catch {
    return {
      authorized: false,
      role: null,
      allowJudgeAccess: false,
      name: null,
    };
  }
}

/**
 * Checks whether an authenticated Firebase UID is an active admin in admins/{uid}.
 * Never creates an admin document automatically.
 */
export async function verifyAdminUid(uid) {
  const res = await resolvePortalRole(uid);
  return res.authorized && res.role === 'admin';
}

/**
 * Google Sign-In only for /admin (accepts active admins only).
 * Rejects and signs out non-allowlisted or judge-only accounts.
 */
export async function signInAdminWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  const credential = await signInWithPopup(auth, provider);
  const user = credential.user;

  const access = await resolvePortalRole(user.uid);
  if (!access.authorized || access.role !== 'admin') {
    await signOut(auth).catch(() => {});
    throw new Error(
      `Access denied. Only active administrators (admins/{uid}.active == true) can enter this portal.`
    );
  }

  return { user, role: access.role, roleName: access.name };
}

/**
 * Google Sign-In only for /judge.
 * Accepts active judges (judges/{uid} or admins/{uid} with role=='judge') and
 * admins with allowJudgeAccess !== false.
 */
export async function signInJudgeWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  const credential = await signInWithPopup(auth, provider);
  const user = credential.user;

  const access = await resolvePortalRole(user.uid);
  if (!access.authorized || !access.allowJudgeAccess) {
    await signOut(auth).catch(() => {});
    throw new Error(
      'Your Google account is not authorized to access the DEXUS judging portal. Please contact the event administrator.'
    );
  }

  return {
    user,
    role: access.role,
    allowJudgeAccess: access.allowJudgeAccess,
    roleName: access.name,
  };
}

export async function signOutAdmin() {
  await signOut(auth);
}

/**
 * Subscribes to live Firestore collections for the Admin Dashboard.
 */
export function subscribeAdminDashboardData({
  onTeams,
  onSessions,
  onFinalSubmissions,
  onError,
}) {
  const unsubTeams = onSnapshot(
    collection(db, 'teams'),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((t) => !t.eventId || t.eventId === PYTHON_CLASH_EVENT_ID);
      onTeams(list);
    },
    onError
  );

  const unsubSessions = onSnapshot(
    collection(db, 'events', PYTHON_CLASH_EVENT_ID, 'sessions'),
    (snap) => {
      const map = {};
      snap.docs.forEach((d) => {
        map[d.id] = { id: d.id, ...d.data() };
      });
      onSessions(map);
    },
    onError
  );

  const unsubFinals = onSnapshot(
    collection(db, 'events', PYTHON_CLASH_EVENT_ID, 'finalSubmissions'),
    (snap) => {
      const map = {};
      snap.docs.forEach((d) => {
        map[d.id] = { id: d.id, ...d.data() };
      });
      onFinalSubmissions(map);
    },
    onError
  );

  return () => {
    unsubTeams();
    unsubSessions();
    unsubFinals();
  };
}

/**
 * Fetches full submission attempt history and live per-question progress for a team.
 */
export async function fetchAdminTeamDetail(teamId) {
  const [attemptsSnap, progressSnap] = await Promise.all([
    getDocs(
      query(
        collection(
          db,
          'events',
          PYTHON_CLASH_EVENT_ID,
          'submissions',
          teamId,
          'attempts'
        ),
        orderBy('clientSubmittedAt', 'desc')
      )
    ),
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
  ]);

  const attempts = attemptsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const progressByQ = {};
  progressSnap.docs.forEach((d) => {
    progressByQ[d.id] = { id: d.id, ...d.data() };
  });

  return { attempts, progressByQ };
}
