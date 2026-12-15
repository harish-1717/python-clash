import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  XCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react';

export default function TestResultsPanel({
  question,
  activeTab,
  onSelectTab,
  runOutput,
  submissionResult,
  isExecuting,
  executionMode,
  submitProgress,
  collapsed,
  onToggleCollapse,
}) {
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);

  useEffect(() => {
    setSelectedCaseIdx(0);
  }, [question.questionId]);

  const sampleCases = question.sampleTestCases || [];
  const activeSample = sampleCases[selectedCaseIdx] || sampleCases[0];
  const activeRunCase = runOutput?.results?.[selectedCaseIdx];

  const passedSampleCount = runOutput ? runOutput.passedCount : 0;
  const totalSampleCount = sampleCases.length;

  return (
    <div className="flex flex-col h-full bg-[#0B0E14] border border-white/[0.08] rounded-xl overflow-hidden">
      {/* Header Bar */}
      <div className="h-9 shrink-0 px-3 flex items-center justify-between border-b border-white/[0.08] bg-[#0B0E14]">
        <div className="flex items-center gap-1 overflow-x-auto">
          {sampleCases.map((tc, idx) => {
            const isActive =
              activeTab === 'cases' && selectedCaseIdx === idx && !collapsed;
            const runMatch = runOutput?.results?.[idx];

            return (
              <button
                key={tc.id}
                type="button"
                onClick={() => {
                  if (collapsed) onToggleCollapse();
                  onSelectTab('cases');
                  setSelectedCaseIdx(idx);
                }}
                className={`relative px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  isActive
                    ? 'text-[#F8F9FA]'
                    : 'text-zinc-400 hover:text-[#F8F9FA]'
                }`}
              >
                {runMatch && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      runMatch.passed ? 'bg-[#35C98B]' : 'bg-[#EF6464]'
                    }`}
                  />
                )}
                <span>Case {idx + 1}</span>
                {isActive && (
                  <motion.div
                    layoutId="activeCaseUnderline"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-x-1 bottom-0 h-0.5 bg-gradient-to-r from-orange-400 to-amber-400"
                  />
                )}
              </button>
            );
          })}

          <div className="w-px h-3.5 bg-white/10 mx-1" />

          <button
            type="button"
            onClick={() => {
              if (collapsed) onToggleCollapse();
              onSelectTab('run');
            }}
            className={`relative px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'run' && !collapsed
                ? 'text-[#F8F9FA]'
                : 'text-zinc-400 hover:text-[#F8F9FA]'
            }`}
          >
            <span>Run Output</span>
            {activeTab === 'run' && !collapsed && (
              <motion.div
                layoutId="activeCaseUnderline"
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                className="absolute inset-x-1 bottom-0 h-0.5 bg-gradient-to-r from-orange-400 to-amber-400"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (collapsed) onToggleCollapse();
              onSelectTab('submission');
            }}
            className={`relative px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'submission' && !collapsed
                ? 'text-[#F8F9FA]'
                : 'text-zinc-400 hover:text-[#F8F9FA]'
            }`}
          >
            <span>Submission Result</span>
            {submissionResult && (
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  submissionResult.accepted ? 'bg-[#35C98B]' : 'bg-[#EF6464]'
                }`}
              />
            )}
            {activeTab === 'submission' && !collapsed && (
              <motion.div
                layoutId="activeCaseUnderline"
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                className="absolute inset-x-1 bottom-0 h-0.5 bg-gradient-to-r from-orange-400 to-amber-400"
              />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isExecuting ? (
            <span className="text-[11px] font-mono text-orange-300">
              {executionMode === 'submit' && submitProgress
                ? `Judging ${submitProgress.current}/${submitProgress.total}`
                : 'Running...'}
            </span>
          ) : (
            <span className="text-[11px] font-mono text-zinc-400 hidden sm:inline">
              {passedSampleCount}/{totalSampleCount} passed
            </span>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand test panel' : 'Collapse test panel'}
            className="p-1 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            {collapsed ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Body */}
      {!collapsed && (
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5">
          <AnimatePresence mode="wait">
            {activeTab === 'cases' && activeSample && (
              <motion.div
                key={`case-${question.questionId}-${selectedCaseIdx}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="space-y-3"
              >
                <div className="px-3 py-1.5 rounded-lg bg-[#050608] border border-white/[0.08] text-xs font-mono text-zinc-100 break-all">
                  {activeSample.input}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    className={`p-3 rounded-lg border ${
                      activeRunCase?.passed
                        ? 'bg-[#35C98B]/8 border-[#35C98B]/30'
                        : 'bg-[#050608] border-white/[0.08]'
                    }`}
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                      Expected
                    </div>
                    <div className="text-xs font-mono text-[#F8F9FA] break-all">
                      {JSON.stringify(activeSample.expected)}
                    </div>
                  </div>

                  <div
                    className={`p-3 rounded-lg border ${
                      activeRunCase
                        ? activeRunCase.passed
                          ? 'bg-[#35C98B]/10 border-[#35C98B]/35'
                          : 'bg-[#EF6464]/10 border-[#EF6464]/40'
                        : 'bg-[#050608] border-white/[0.08]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                        Actual
                      </span>
                      {activeRunCase && (
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                            activeRunCase.passed
                              ? 'text-[#35C98B]'
                              : 'text-[#EF6464]'
                          }`}
                        >
                          {activeRunCase.passed ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              Passed
                            </>
                          ) : (
                            <>
                              <AlertCircle className="w-3 h-3" />
                              {activeRunCase.errorType || 'Error'}
                            </>
                          )}
                        </span>
                      )}
                    </div>
                    <div
                      className={`text-xs font-mono break-all ${
                        activeRunCase
                          ? activeRunCase.passed
                            ? 'text-[#35C98B]'
                            : 'text-[#EF6464]'
                          : 'text-zinc-500'
                      }`}
                    >
                      {activeRunCase
                        ? activeRunCase.actualDisplay
                        : 'Run sample tests to inspect output'}
                    </div>
                    {activeRunCase?.error && (
                      <div className="mt-2 pt-2 border-t border-[#EF6464]/20 text-[11px] font-mono text-[#EF6464] whitespace-pre-wrap">
                        {activeRunCase.error}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'run' && (
              <motion.div
                key={`run-${question.questionId}-${runOutput?.timestamp || 'empty'}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
              >
                {!runOutput ? (
                  <p className="text-xs text-zinc-400 py-4">
                    Click <span className="text-[#F8F9FA] font-medium">Run</span> to
                    execute all {sampleCases.length} sample test cases.
                  </p>
                ) : (
                  <div className="divide-y divide-white/10">
                    {runOutput.results.map((r) => (
                      <div key={r.index} className="py-2.5 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#F8F9FA] flex items-center gap-2">
                            {r.passed ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#35C98B]" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5 text-[#EF6464]" />
                            )}
                            Case {r.index}
                          </span>
                          <span className="text-[11px] font-mono text-zinc-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {r.executionTimeMs}ms
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                          <div className="text-zinc-400 truncate">
                            Expected:{' '}
                            <span className="text-[#35C98B]">
                              {r.expectedDisplay}
                            </span>
                          </div>
                          <div className="text-zinc-400 truncate">
                            Actual:{' '}
                            <span
                              className={
                                r.passed ? 'text-[#35C98B]' : 'text-[#EF6464]'
                              }
                            >
                              {r.actualDisplay}
                            </span>
                          </div>
                        </div>
                        {r.error && (
                          <pre className="text-[11px] font-mono text-[#EF6464] bg-[#EF6464]/10 px-2.5 py-1.5 rounded whitespace-pre-wrap">
                            {r.error}
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'submission' && (
              <motion.div
                key={`sub-${question.questionId}-${submissionResult?.timestamp || 'empty'}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="space-y-3"
              >
                {!submissionResult ? (
                  <p className="text-xs text-zinc-400 py-4">
                    Click{' '}
                    <span className="text-orange-300 font-medium">Submit</span>{' '}
                    to evaluate your solution against the full submission suite.
                  </p>
                ) : submissionResult.accepted ? (
                  <div className="p-3.5 rounded-lg bg-[#35C98B]/10 border border-[#35C98B]/35 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-[#35C98B]" />
                      <div>
                        <div className="text-sm font-semibold text-[#35C98B]">
                          ACCEPTED
                        </div>
                        <div className="text-xs text-zinc-200">
                          All {submissionResult.passedTestCases}/
                          {submissionResult.totalTestCases} submission test
                          cases passed.
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-mono text-[#35C98B]">
                      100%
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="p-3 rounded-lg bg-[#EF6464]/10 border border-[#EF6464]/35 flex items-center gap-2.5">
                      <XCircle className="w-4 h-4 text-[#EF6464] shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-[#EF6464]">
                          {submissionResult.failureDetail?.isHidden
                            ? `Hidden Test Case Failed (${submissionResult.status})`
                            : submissionResult.status}
                        </div>
                        <div className="text-xs text-zinc-200">
                          Test Case Number: #{submissionResult.failedCaseNumber} ({submissionResult.passedTestCases}/{submissionResult.totalTestCases} passed)
                        </div>
                      </div>
                    </div>

                    {submissionResult.failureDetail && (
                      <div className="space-y-2.5 text-xs font-mono">
                        <div className="p-2.5 rounded-lg bg-[#050608] border border-white/[0.08]">
                          <div className="text-[10px] font-sans uppercase text-zinc-400 mb-1">
                            Input
                          </div>
                          <div className="text-zinc-200 break-all">
                            {submissionResult.failureDetail.inputDisplay}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="p-2.5 rounded-lg bg-[#050608] border border-white/[0.08]">
                            <div className="text-[10px] font-sans uppercase text-zinc-400 mb-1">
                              Expected
                            </div>
                            <div className="text-[#35C98B] break-all">
                              {submissionResult.failureDetail.expectedDisplay}
                            </div>
                          </div>
                          <div className="p-2.5 rounded-lg bg-[#050608] border border-[#EF6464]/35">
                            <div className="text-[10px] font-sans uppercase text-zinc-400 mb-1">
                              Actual
                            </div>
                            <div className="text-[#EF6464] break-all">
                              {submissionResult.failureDetail.actualDisplay}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    {submissionResult.failureDetail?.error && (
                      <pre className="text-[11px] font-mono text-[#EF6464] bg-[#EF6464]/10 p-2.5 rounded-lg whitespace-pre-wrap">
                        {submissionResult.failureDetail.error}
                      </pre>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
