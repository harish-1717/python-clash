import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  Loader2,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';
import BrandLogos from './BrandLogos';
import OrangeArenaBackdrop from './OrangeArenaBackdrop';

export default function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const prefersReduced = useReducedMotion();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setError('');
    setLoading(true);
    try {
      await onLogin(email, password);
    } catch (err) {
      setError(err?.message || 'Invalid team credentials.');
      setShakeKey((k) => k + 1);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#050608] text-[#F8F9FA] flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      <OrangeArenaBackdrop />

      <div className="relative z-10 max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Editorial Arena Showcase */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-7 space-y-6 text-center lg:text-left"
        >
          <div className="flex justify-center lg:justify-start">
            <BrandLogos size="md" />
          </div>

          <div className="space-y-3">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12, duration: 0.45 }}
              className="text-[11px] font-mono font-semibold uppercase tracking-[0.28em] text-orange-400"
            >
              DEXUS Technical Arena
            </motion.div>

            <motion.h1
              initial={prefersReduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18, duration: 0.5 }}
              className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-[1.05]"
            >
              PYTHON{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500">
                CLASH
              </span>
            </motion.h1>

            <motion.p
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.28, duration: 0.5 }}
              className="text-sm sm:text-base text-zinc-400 max-w-lg mx-auto lg:mx-0 leading-relaxed"
            >
              Five algorithmic challenges. One hour on the clock. Precision Python execution directly in your arena terminal.
            </motion.p>
          </div>

          {/* Credential Format Callout (Clean Terminal Line) */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.36, duration: 0.45 }}
            className="inline-flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 px-4 py-3 rounded-xl bg-[#0B0D12]/90 border border-white/10 text-left"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-300">
              <KeyRound className="w-4 h-4 text-orange-400 shrink-0" />
              <span>Team Password Format:</span>
            </div>
            <code className="text-xs font-mono font-semibold text-transparent bg-clip-text bg-gradient-to-r from-orange-300 to-amber-400">
              dexus-teamname
            </code>
            <span className="text-[11px] text-zinc-500">
              (all lowercase)
            </span>
          </motion.div>
        </motion.div>

        {/* Right Sleek Auth Panel */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5"
        >
          <motion.div
            key={shakeKey}
            animate={
              shakeKey > 0
                ? { x: [0, -10, 10, -7, 7, -3, 3, 0] }
                : { x: 0 }
            }
            transition={{ duration: 0.4 }}
            className="bg-[#0B0D12]/95 backdrop-blur-xl border border-white/10 rounded-2xl p-6 sm:p-8 shadow-[0_30px_90px_rgba(0,0,0,0.75)]"
          >
            <div className="mb-6">
              <h2 className="text-lg font-bold text-white tracking-tight">
                Team Sign In
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Enter your registered team email and password.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="team-email"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Team Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="team-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="team@college.edu"
                    disabled={loading}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#050608] border border-white/12 focus:border-orange-400 text-sm text-white placeholder:text-zinc-600 outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="team-password"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    Password
                  </label>
                  <span className="text-[11px] font-mono text-zinc-500">
                    dexus-teamname
                  </span>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="team-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="dexus-yourteam"
                    disabled={loading}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#050608] border border-white/12 focus:border-orange-400 text-sm text-white placeholder:text-zinc-600 outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: 'auto' }}
                    exit={{ opacity: 0, y: -6, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#EF6464]/10 border border-[#EF6464]/35 text-xs text-[#EF6464]">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                type="submit"
                disabled={loading}
                whileHover={loading || prefersReduced ? {} : { scale: 1.01 }}
                whileTap={loading || prefersReduced ? {} : { scale: 0.99 }}
                className="w-full mt-2 py-3 px-4 rounded-xl font-bold text-sm text-black bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500 hover:brightness-110 disabled:opacity-65 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-[0_10px_30px_-8px_rgba(251,146,60,0.45)] transition-all cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Entering Arena...</span>
                  </>
                ) : (
                  <>
                    <span>Enter Competition</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </form>

            <div className="mt-6 pt-4 border-t border-white/[0.08] flex items-center justify-between text-[11px] text-zinc-500">
              <span>5 Python Challenges</span>
              <span>Duration: 01:00:30</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
