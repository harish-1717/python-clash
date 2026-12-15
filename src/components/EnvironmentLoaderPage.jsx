import React, { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Check, AlertTriangle, RotateCcw } from 'lucide-react';
import BrandLogos from './BrandLogos';
import OrangeArenaBackdrop from './OrangeArenaBackdrop';
import LotEmblem from './emblems/LotEmblem';
import { resolveTeamLot } from '../data/lotIdentities';
import { pythonRunner } from '../engine/pythonRunner';
import { QUESTIONS } from '../data/questions';
import { loadAllQuestionProgress } from '../firebase/progressService';
import { ensureCompetitionSession } from '../firebase/sessionService';

const INIT_STEPS = [
  { key: 'python', label: 'Initializing Python environment' },
  { key: 'editor', label: 'Preparing code editor' },
  { key: 'challenges', label: 'Loading programming challenges' },
  { key: 'progress', label: 'Restoring saved progress' },
  { key: 'session', label: 'Preparing competition session' },
];

export default function EnvironmentLoaderPage({ team, uid, onReady }) {
  const [completedSteps, setCompletedSteps] = useState({});
  const [activeStepKey, setActiveStepKey] = useState('python');
  const [slowNotice, setSlowNotice] = useState(false);
  const [error, setError] = useState('');
  const runningRef = useRef(false);
  const prefersReduced = useReducedMotion();
  const teamLot = resolveTeamLot(team);

  const runInitialization = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    setError('');
    setSlowNotice(false);
    setCompletedSteps({});
    setActiveStepKey('python');

    const slowTimer = setTimeout(() => {
      setSlowNotice(true);
    }, 6500);

    try {
      // 1. Real Pyodide WASM engine initialization
      setActiveStepKey('python');
      await pythonRunner.init();
      setCompletedSteps((prev) => ({ ...prev, python: true }));

      // 2. Real Monaco Editor chunk preload
      setActiveStepKey('editor');
      await import('@monaco-editor/react');
      setCompletedSteps((prev) => ({ ...prev, editor: true }));

      // 3. Verify challenge definitions are loaded
      setActiveStepKey('challenges');
      if (!Array.isArray(QUESTIONS) || QUESTIONS.length !== 5) {
        throw new Error('Failed to load all 5 Python Clash challenges.');
      }
      setCompletedSteps((prev) => ({ ...prev, challenges: true }));

      // 4. Restore saved team code & question statuses from Firestore
      setActiveStepKey('progress');
      const progressMap = await loadAllQuestionProgress({
        teamId: team.teamId,
        uid,
        questions: QUESTIONS,
      });
      setCompletedSteps((prev) => ({ ...prev, progress: true }));

      // 5. Ensure persistent competition session (never resets an existing timer)
      setActiveStepKey('session');
      const session = await ensureCompetitionSession({
        teamId: team.teamId,
        uid,
      });
      setCompletedSteps((prev) => ({ ...prev, session: true }));

      clearTimeout(slowTimer);
      setTimeout(() => {
        onReady({ progressMap, session });
      }, 260);
    } catch (err) {
      clearTimeout(slowTimer);
      console.error('Environment initialization failed:', err);
      setError(
        err?.message ||
          'Initialization failed while preparing the competition environment. Please retry.'
      );
      runningRef.current = false;
    }
  }, [team.teamId, uid, onReady]);

  useEffect(() => {
    runInitialization();
  }, [runInitialization]);

  const completedCount = Object.values(completedSteps).filter(Boolean).length;
  const progressPercent = Math.round((completedCount / INIT_STEPS.length) * 100);
  const activeStepObj =
    INIT_STEPS.find((s) => s.key === activeStepKey) || INIT_STEPS[INIT_STEPS.length - 1];

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#050608] text-[#F8F9FA] flex flex-col">
      <OrangeArenaBackdrop />

      {/* Header */}
      <header className="relative z-20 flex items-center justify-between px-6 sm:px-10 py-5 border-b border-white/[0.06]">
        <BrandLogos variant="dark" size="sm" />
        <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-orange-300/80">
          Arena Boot
        </span>
      </header>

      {/* Center orbital launch stage */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-xl flex flex-col items-center text-center">
          {/* Concentric Orbital Rings + GRAND Team Emblem */}
          <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center mb-6">
            <div
              className="absolute inset-4 rounded-full pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,140,66,0.22) 0%, rgba(255,183,3,0.08) 52%, transparent 75%)',
              }}
            />

            <svg
              viewBox="0 0 260 260"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <defs>
                <linearGradient id="loaderOrbitGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FB923C" />
                  <stop offset="50%" stopColor="#FFB703" />
                  <stop offset="100%" stopColor="#F97316" />
                </linearGradient>
              </defs>

              {/* Outer dashed orbit */}
              <motion.circle
                cx="130"
                cy="130"
                r="118"
                fill="none"
                stroke="url(#loaderOrbitGrad)"
                strokeWidth="1.25"
                strokeDasharray="10 10"
                opacity="0.45"
                style={{ originX: '130px', originY: '130px' }}
                animate={prefersReduced ? {} : { rotate: 360 }}
                transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
              />

              {/* Inner counter-rotating arc */}
              <motion.circle
                cx="130"
                cy="130"
                r="98"
                fill="none"
                stroke="url(#loaderOrbitGrad)"
                strokeWidth="2"
                strokeDasharray="90 220"
                strokeLinecap="round"
                opacity="0.8"
                style={{ originX: '130px', originY: '130px' }}
                animate={prefersReduced ? {} : { rotate: -360 }}
                transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
              />
            </svg>

            <motion.div
              animate={prefersReduced ? {} : { scale: [1, 1.03, 1] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
              className="relative z-10 drop-shadow-[0_14px_38px_rgba(255,140,66,0.3)]"
            >
              <LotEmblem lot={teamLot} size={132} animated={!prefersReduced} />
            </motion.div>
          </div>

          {/* GRAND Team Name */}
          <div className="mb-7">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-orange-300/80 mb-1.5">
              Preparing Workspace For
            </p>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#F8F9FA]">
              {team?.teamName || 'TEAM'}
            </h1>
          </div>

          {/* Sleek Active Stage Readout + Progress Bar */}
          <div className="w-full max-w-md">
            <div className="flex items-center justify-between text-xs mb-2.5">
              <AnimatePresence mode="wait">
                <motion.span
                  key={error ? 'error' : activeStepObj.key}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className={
                    error
                      ? 'text-red-400 font-medium'
                      : 'text-[#E2E8F0] font-medium tracking-wide'
                  }
                >
                  {error ? 'Initialization interrupted' : activeStepObj.label}
                </motion.span>
              </AnimatePresence>
              <span className="font-mono font-bold bg-gradient-to-r from-orange-300 to-amber-400 bg-clip-text text-transparent">
                {progressPercent}%
              </span>
            </div>

            {/* Gradient Progress Track */}
            <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden border border-white/[0.06]">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500 shadow-[0_0_14px_rgba(255,160,66,0.5)]"
                initial={{ width: '0%' }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
              />
            </div>

            {/* Compact 5-Stage Pipeline */}
            <div className="mt-6 space-y-2 text-left">
              {INIT_STEPS.map((step, idx) => {
                const isDone = Boolean(completedSteps[step.key]);
                const isActive = !error && activeStepKey === step.key && !isDone;
                return (
                  <div
                    key={step.key}
                    className={`flex items-center justify-between px-3.5 py-2 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-orange-400/[0.08] border border-orange-400/25'
                        : isDone
                          ? 'bg-white/[0.02] border border-white/[0.05]'
                          : 'border border-transparent opacity-45'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold ${
                          isDone
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            : isActive
                              ? 'bg-orange-400/20 text-orange-300 border border-orange-400/50'
                              : 'bg-white/[0.05] text-[#7E8898]'
                        }`}
                      >
                        {isDone ? <Check className="w-3 h-3" /> : `0${idx + 1}`}
                      </span>
                      <span
                        className={`text-xs sm:text-sm ${
                          isDone
                            ? 'text-[#9AA4B2]'
                            : isActive
                              ? 'text-[#F8F9FA] font-medium'
                              : 'text-[#6E7785]'
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>

                    {isActive && (
                      <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
                    )}
                    {isDone && (
                      <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400/90">
                        Ready
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Slow notice */}
            {slowNotice && !error && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-4 text-xs text-orange-300/80"
              >
                Downloading the Python WebAssembly runtime for the first time — this can take a
                few extra seconds.
              </motion.p>
            )}

            {/* Real error & retry */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 p-4 rounded-xl bg-red-500/10 border border-red-400/25 text-left"
              >
                <div className="flex items-start gap-2.5 text-red-300 text-xs sm:text-sm">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    pythonRunner.terminateWorker();
                    runInitialization();
                  }}
                  className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-orange-400 to-amber-400 text-[#050608] text-xs font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retry Initialization
                </button>
              </motion.div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
