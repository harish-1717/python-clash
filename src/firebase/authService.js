import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';
import { auth, db, PYTHON_CLASH_EVENT_ID } from './config';

function mapAuthError(err) {
  const code = err?.code || '';
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-email'
  ) {
    return 'Invalid team email or password. Please verify your DEXUS credentials.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed attempts. Please wait a moment before trying again.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while connecting to Firebase Authentication. Check your internet connection.';
  }
  if (code === 'auth/user-disabled') {
    return 'This team account has been disabled. Contact the event coordinator.';
  }
  return err?.message || 'Authentication failed. Please try again.';
}

/**
 * Fetches the Firestore team document matching the authenticated UID
 * and verifies access to the python-clash event.
 */
export async function fetchAuthorizedTeamForUser(uid) {
  if (!uid) {
    throw new Error('Missing authenticated user UID.');
  }

  const teamsRef = collection(db, 'teams');
  const q = query(teamsRef, where('uid', '==', uid), limit(1));
  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    throw new Error(
      'No registered DEXUS team record is linked to this account.'
    );
  }

  const docSnap = snapshot.docs[0];
  const data = docSnap.data();

  if (data.eventId !== PYTHON_CLASH_EVENT_ID) {
    throw new Error(
      `This team is registered for "${data.eventName || data.eventId || 'another event'}", not Python Clash.`
    );
  }

  if (data.accountStatus && data.accountStatus !== 'active') {
    throw new Error(
      `Team account status is "${data.accountStatus}". Access denied.`
    );
  }

  return {
    teamId: data.teamId || docSnap.id,
    teamName: data.teamName || 'Team',
    email: data.email || '',
    college: data.college || '',
    programme: data.programme || '',
    uid: data.uid,
    eventId: data.eventId,
    eventName: data.eventName || 'PYTHON CLASH',
    participants: Array.isArray(data.participants) ? data.participants : [],
    accountStatus: data.accountStatus || 'active',
    lot: data.lot || null,
    lotId: data.lotId || null,
    lotName: data.lotName || null,
  };
}

/**
 * Authenticates a team using Firebase Email/Password Auth and verifies event access.
 */
export async function loginTeam(email, password) {
  const trimmedEmail = (email || '').trim();
  if (!trimmedEmail || !password) {
    throw new Error('Please enter both your team email and password.');
  }

  let credential;
  try {
    credential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
  } catch (err) {
    throw new Error(mapAuthError(err));
  }

  try {
    const team = await fetchAuthorizedTeamForUser(credential.user.uid);
    return { user: credential.user, team };
  } catch (err) {
    // Sign out immediately if the Firebase user is not authorized for Python Clash
    await signOut(auth).catch(() => {});
    throw err;
  }
}

export async function logoutTeam() {
  await signOut(auth);
}

export function subscribeToAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}
