import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Cpu, Loader2, Sparkles, AlertTriangle } from 'lucide-react';

const STAGES = [
  { key: 'initializing', label: 'Initializing Python runtime' },
  { key: 'loading-env', label: 'Loading Python environment' },
  { key: 'preparing-engine', label: 'Preparing execution engine' },
  { key: 'ready', label: 'Python ready' },
];

function getStageIndex(stage) {
  const idx = STAGES.findIndex((s) => s.key === stage);
  return idx === -1 ? 0 : idx;
}

export default function PyodideLoaderOverlay({ stage, visible, onRetry }) {
  const activeIdx = getStageIndex(stage);
  const isError = stage === 'error';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35 } }}
          className="fixed inset-0 z-40 bg-[#050608]/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-md bg-[#0B0E14] border border-white/10 rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-orange-400/10 border border-orange-400/30 flex items-center justify-center">
                {isError ? (
                  <AlertTriangle className="w-5 h-5 text-[#EF6464]" />
                ) : stage === 'ready' ? (
                  <Sparkles className="w-5 h-5 text-[#35C98B]" />
                ) : (
                  <Cpu className="w-5 h-5 text-orange-400 animate-pulse" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#F8F9FA]">
                  {isError
                    ? 'Python Runtime Failed to Load'
                    : 'Pyodide WebAssembly Engine'}
                </h3>
                <p className="text-xs text-zinc-400">
                  {isError
                    ? 'Check your network connection and retry.'
                    : 'Booting isolated Python 3 execution worker'}
                </p>
              </div>
            </div>

            {!isError && (
              <div className="space-y-2.5">
                {STAGES.map((s, idx) => {
                  const isDone = stage === 'ready' || idx < activeIdx;
                  const isCurrent = stage !== 'ready' && idx === activeIdx;

                  return (
                    <motion.div
                      key={s.key}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.06 }}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs transition-colors ${
                        isDone
                          ? 'bg-[#35C98B]/10 border-[#35C98B]/30 text-[#35C98B]'
                          : isCurrent
                            ? 'bg-orange-400/10 border-orange-400/35 text-orange-300'
                            : 'bg-white/[0.02] border-white/[0.06] text-zinc-500'
                      }`}
                    >
                      <span className="font-medium">{s.label}</span>
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-[#35C98B]" />
                      ) : isCurrent ? (
                        <Loader2 className="w-4 h-4 text-orange-400 animate-spin" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-zinc-700" />
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}

            {isError && (
              <button
                type="button"
                onClick={onRetry}
                className="w-full mt-2 py-2 px-4 rounded-xl bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500 text-[#050608] font-bold text-xs transition-colors cursor-pointer"
              >
                Retry Initialization
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
