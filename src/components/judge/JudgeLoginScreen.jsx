import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Loader2, ShieldAlert, Award } from 'lucide-react';
import BrandLogos from '../BrandLogos';

function GoogleLogo() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export default function JudgeLoginScreen({ onGoogleLogin, externalError }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const prefersReduced = useReducedMotion();

  const displayError = error || externalError;
  const isAccessRestricted =
    Boolean(displayError) &&
    /not authorized|access restricted|access denied/i.test(displayError);

  const handleGoogleClick = async () => {
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      await onGoogleLogin();
    } catch (err) {
      setError(
        err?.message ||
          'Google sign-in could not be completed. Please try again.'
      );
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-slate-50 text-slate-900 flex flex-col justify-between p-5 sm:p-8">
      <header className="relative z-10 flex items-center justify-center pt-2">
        <BrandLogos variant="light" size="md" />
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center py-8">
        <motion.div
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-7 sm:p-9 shadow-sm text-center space-y-6"
        >
          <div className="mx-auto w-14 h-14 rounded-2xl bg-orange-600 text-white flex items-center justify-center shadow-sm">
            <Award className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-orange-600">
              Python Clash · 100-Mark Rubric
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              DEXUS Judge Portal
            </h1>
            <p className="text-sm text-slate-600">
              Authorized judging workspace for code evaluation, complexity
              scoring, and official winner selection.
            </p>
          </div>

          {displayError && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-left space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-700">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  {isAccessRestricted ? 'Access Restricted' : 'Sign-In Issue'}
                </span>
              </div>
              <p className="text-xs text-red-700 leading-relaxed">
                {displayError}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleClick}
            disabled={loading}
            className="w-full min-h-[50px] px-5 py-3.5 rounded-xl bg-white border border-slate-300 text-slate-900 font-bold text-sm hover:bg-slate-50 hover:border-slate-400 active:scale-[0.99] transition-all flex items-center justify-center gap-3 shadow-xs cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin text-orange-600" />
            ) : (
              <GoogleLogo />
            )}
            <span>
              {loading ? 'Verifying Judge Access...' : 'Continue with Google'}
            </span>
          </button>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            Access is restricted to authorized judges and event administrators.
            Participant accounts cannot enter this portal.
          </p>
        </motion.div>
      </main>

      <footer className="relative z-10 text-center text-[11px] text-slate-500">
        DEXUS · Python Clash Judging System
      </footer>
    </div>
  );
}
