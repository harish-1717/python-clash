import React, { useEffect, useState } from 'react';
import { Loader2, Terminal } from 'lucide-react';
import { subscribeToAuthState } from '../../firebase/authService';
import {
  resolvePortalRole,
  signInAdminWithGoogle,
  signOutAdmin,
} from '../../firebase/adminService';
import AdminLoginScreen from './AdminLoginScreen';
import AdminDashboard from './AdminDashboard';
import JudgeScoringPortal from '../judge/JudgeScoringPortal';

export default function AdminPortal() {
  const [checking, setChecking] = useState(true);
  const [portalSession, setPortalSession] = useState(null);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const unsubscribe = subscribeToAuthState(async (firebaseUser) => {
      if (!firebaseUser) {
        setPortalSession(null);
        setChecking(false);
        return;
      }

      const access = await resolvePortalRole(firebaseUser.uid);
      if (!access.authorized || access.role !== 'admin') {
        await signOutAdmin().catch(() => {});
        setPortalSession(null);
        setAuthError(
          `Access denied. Only active administrators (admins/{uid}.active == true) can enter this portal.`
        );
      } else {
        setAuthError('');
        setPortalSession({
          user: firebaseUser,
          role: access.role,
          roleName: access.name,
        });
      }
      setChecking(false);
    });

    return () => unsubscribe();
  }, []);

  const handleGoogleLogin = async () => {
    setAuthError('');
    const result = await signInAdminWithGoogle();
    setPortalSession(result);
  };

  const handleLogout = async () => {
    await signOutAdmin();
    setPortalSession(null);
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-[#050608] flex flex-col items-center justify-center gap-3 text-zinc-400">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-orange-400 to-amber-400 text-[#050608] flex items-center justify-center">
          <Terminal className="w-5 h-5" />
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-400" />
          <span>Verifying portal authorization...</span>
        </div>
      </div>
    );
  }

  if (!portalSession) {
    return (
      <AdminLoginScreen
        onGoogleLogin={handleGoogleLogin}
        externalError={authError}
      />
    );
  }

  if (portalSession.role === 'judge') {
    return (
      <JudgeScoringPortal
        user={portalSession.user}
        judgeName={portalSession.roleName}
        isAdmin={false}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <AdminDashboard
      adminUser={portalSession.user}
      roleName={portalSession.roleName}
      onLogout={handleLogout}
    />
  );
}
