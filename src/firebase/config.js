import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const PYTHON_CLASH_EVENT_ID = 'python-clash';

const firebaseConfig = {
  apiKey: 'AIzaSyByeslxePKecZSO7O-ugvr9jCSaUEyViT4',
  authDomain: 'python-clash.firebaseapp.com',
  projectId: 'python-clash',
  storageBucket: 'python-clash.firebasestorage.app',
  messagingSenderId: '132458605654',
  appId: '1:132458605654:web:b57e30aa9bc301a9b75ff7',
  measurementId: 'G-XN33GZ66T8',
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Ensure persistent session across browser refreshes
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore persistence setup errors in restricted storage environments
});

export { app, auth, db };
