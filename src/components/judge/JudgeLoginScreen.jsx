import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Loader2, ShieldAlert, Award, LogOut } from 'lucide-react';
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
    <div className="relative min-h-screen w-full overflow-hidden bg-gradient-to-b from-[#FFFDF9] via-[#FFF8F0] to-[#FFEFDF] text-stone-900 flex flex-col justify-between p-5 sm:p-8">
      {/* Subtle warm peach & gold ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-[340px] rounded-full opacity-70 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(251,146,60,0.22) 0%, rgba(251,191,36,0.14) 55%, transparent 78%)',
        }}
      />

      <header className="relative z-10 flex items-center justify-center pt-2">
        <BrandLogos variant="light" size="md" />
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center py-8">
        <motion.div
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md rounded-3xl bg-white/95 backdrop-blur-md border border-orange-200/80 p-7 sm:p-9 shadow-[0_22px_60px_rgba(234,88,12,0.1)] text-center space-y-6"
        >
          <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-[0_10px_26px_rgba(249,115,22,0.28)]">
            <Award className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.24em] text-orange-600">
              Python Clash
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-stone-900">
              DEXUS Judge Portal
            </h1>
            <p className="text-sm text-stone-600">
              A dedicated space for our authorized judges.
            </p>
          </div>

          {displayError && (
            <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-left space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-red-700">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  {isAccessRestricted ? 'Access Restricted' : 'Sign-In Issue'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-red-800 leading-relaxed">
                {isAccessRestricted
                  ? 'Your Google account is not authorized to access the DEXUS judging portal. Please contact the event administrator.'
                  : displayError}
              </p>
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleClick}
            className="w-full min-h-[54px] rounded-2xl bg-white hover:bg-orange-50/60 border-2 border-orange-200 hover:border-orange-400 text-stone-900 font-bold text-sm sm:text-base flex items-center justify-center gap-3 shadow-sm hover:shadow-md active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
                <span>Verifying authorization...</span>
              </>
            ) : isAccessRestricted ? (
              <>
                <LogOut className="w-4 h-4 text-orange-600" />
                <span>Try Another Google Account</span>
              </>
            ) : (
              <>
                <GoogleLogo />
                <span>Continue with Google</span>
              </>
            )}
          </button>

          <p className="text-[11px] text-stone-500 leading-relaxed">
            Google Sign-In is required. Only pre-authorized judge accounts can
            view teams and submit scores.
          </p>
        </motion.div>
      </main>

      <footer className="relative z-10 text-center text-[11px] text-stone-500 pb-1">
        DEXUS · Python Clash Official Judging Workspace
      </footer>
    </div>
  );
}
