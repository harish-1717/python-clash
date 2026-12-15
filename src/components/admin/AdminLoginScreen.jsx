import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, ShieldCheck, Loader2 } from 'lucide-react';
import BrandLogos from '../BrandLogos';
import OrangeArenaBackdrop from '../OrangeArenaBackdrop';

export default function AdminLoginScreen({ onGoogleLogin, externalError }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const displayError = error || externalError;

  const handleClick = async () => {
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      await onGoogleLogin();
    } catch (err) {
      setError(err?.message || 'Google sign-in failed.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#050608] text-[#F8F9FA] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <OrangeArenaBackdrop />

      <div className="relative z-10 mb-6">
        <BrandLogos variant="dark" size="md" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-md bg-[#0B0E14]/95 backdrop-blur-md border border-white/[0.08] rounded-2xl p-7 shadow-2xl"
      >
        <div className="mb-5">
          <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-orange-300/90">
            DEXUS · Python Clash
          </div>
          <h1 className="text-lg font-bold text-[#F8F9FA] mt-1">
            DEXUS Python Clash — Admin
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Restricted competition control, results &amp; submissions audit
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-[#050608] border border-white/[0.08] text-xs text-zinc-400 mb-5 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
          <span>
            Google Sign-In only. Access requires an active{' '}
            <code className="text-white">admins/{'{uid}'}</code> record with{' '}
            <code className="text-[#35C98B]">active: true</code>.
          </span>
        </div>

        {displayError && (
          <div className="mb-4 p-3 rounded-xl bg-[#EF6464]/10 border border-[#EF6464]/35 text-xs text-[#EF6464] flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="break-all">{displayError}</span>
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleClick}
          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500 hover:brightness-105 text-[#050608] font-bold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Verifying Google account...</span>
            </>
          ) : (
            <span>Sign in with Google</span>
          )}
        </button>
      </motion.div>
    </div>
  );
}
