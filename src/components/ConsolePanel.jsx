import React, { memo, useEffect, useRef, useState } from 'react';
import {
  Terminal,
  Trash2,
  Copy,
  Check,
  Loader2,
  PanelRightClose,
} from 'lucide-react';

const ConsolePanel = memo(function ConsolePanel({
  consoleState,
  isExecuting,
  executionMode,
  onClear,
  onToggleCollapse,
}) {
  const bodyRef = useRef(null);
  const copyTimerRef = useRef(null);
  const [copied, setCopied] = useState(false);

  const hasText = Boolean(consoleState?.plainText);
  const isIdle = !consoleState || consoleState.status === 'idle';
  const canClear = !isExecuting && !isIdle;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Auto-scroll to the latest output after execution updates
  useEffect(() => {
    if (bodyRef.current && consoleState?.timestamp) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [consoleState?.timestamp]);

  const handleCopy = async () => {
    if (!hasText) return;
    try {
      await navigator.clipboard.writeText(consoleState.plainText);
      setCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  let statusPill;
  if (isExecuting) {
    statusPill = (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-orange-400/15 text-orange-300 border border-orange-400/30">
        <Loader2 className="w-2.5 h-2.5 animate-spin" />
        {executionMode === 'submit' ? 'Judging' : 'Running'}
      </span>
    );
  } else if (consoleState?.status === 'error') {
    statusPill = (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#EF6464]/15 text-[#EF6464] border border-[#EF6464]/30">
        <span className="w-1.5 h-1.5 rounded-full bg-[#EF6464]" />
        Error
      </span>
    );
  } else if (consoleState?.status === 'success') {
    statusPill = (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#35C98B]/15 text-[#35C98B] border border-[#35C98B]/30">
        <span className="w-1.5 h-1.5 rounded-full bg-[#35C98B]" />
        Completed
      </span>
    );
  } else {
    statusPill = (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-white/[0.04] text-zinc-400 border border-white/[0.08]">
        <span className="w-1.5 h-1.5 rounded-full bg-zinc-500" />
        Ready
      </span>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#0B0E14] border border-white/[0.08] rounded-xl overflow-hidden">
      {/* Console Header */}
      <div className="h-10 shrink-0 px-3 flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0B0E14]">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="w-3.5 h-3.5 text-orange-400 shrink-0" />
          <span className="text-xs font-semibold text-[#F8F9FA] tracking-tight">
            Console
          </span>
          {statusPill}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!hasText}
            title="Copy console output"
            aria-label="Copy console output"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-zinc-400 hover:text-[#F8F9FA] hover:bg-white/[0.06] active:bg-white/[0.1] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-[#35C98B]" />
                <span className="text-[#35C98B] hidden sm:inline">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span className="hidden sm:inline">Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClear}
            disabled={!canClear}
            title="Clear console output"
            aria-label="Clear console output"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-zinc-400 hover:text-[#F8F9FA] hover:bg-white/[0.06] active:bg-white/[0.1] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span className="hidden sm:inline">Clear</span>
          </button>

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Collapse console and test cases panel"
              aria-label="Collapse console and test cases panel"
              className="hidden lg:inline-flex p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <PanelRightClose className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Independent Scrollable Terminal Body */}
      <div
        ref={bodyRef}
        className="flex-1 min-h-0 overflow-y-auto bg-[#050608] p-3 font-mono text-[12px] leading-relaxed"
      >
        {isExecuting ? (
          <div className="h-full flex items-center gap-2 text-zinc-400 text-xs">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-400 shrink-0" />
            <span>
              {executionMode === 'submit'
                ? 'Executing submission test suite...'
                : 'Executing Python code...'}
            </span>
          </div>
        ) : isIdle ? (
          <div className="h-full flex flex-col justify-center items-start text-zinc-500 text-xs space-y-1 select-none">
            <div className="text-zinc-400 font-medium">
              Python output console ready
            </div>
            <div>
              Click <span className="text-[#F8F9FA]">Run</span> to view{' '}
              <code className="text-orange-300">print()</code> output and runtime
              diagnostics here.
            </div>
          </div>
        ) : !consoleState.hasOutput ? (
          <div className="text-zinc-400 text-xs">
            {consoleState.mode === 'submit'
              ? 'Submission finished with no console output.'
              : 'Program finished with no console output (no print() statements executed).'}
          </div>
        ) : (
          <div className="space-y-3">
            {consoleState.entries.map((entry, idx) => (
              <div
                key={`${entry.caseIndex ?? 'hidden'}-${idx}`}
                className="space-y-1.5"
              >
                {consoleState.entries.length > 1 && entry.caseIndex && (
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500 border-b border-white/[0.06] pb-0.5">
                    {consoleState.mode === 'submit'
                      ? `Test Case ${entry.caseIndex}`
                      : `Sample Case ${entry.caseIndex}`}
                  </div>
                )}

                {entry.stdout && (
                  <pre className="text-zinc-100 whitespace-pre-wrap break-words m-0 font-mono text-[12px] leading-relaxed">
                    {entry.stdout}
                  </pre>
                )}

                {entry.stderr && (
                  <pre className="text-[#EF6464] bg-[#EF6464]/10 border border-[#EF6464]/25 rounded-lg p-2.5 whitespace-pre-wrap break-words m-0 font-mono text-[11.5px] leading-relaxed">
                    {entry.stderr}
                  </pre>
                )}

                {entry.error && (
                  <pre className="text-[#EF6464] bg-[#EF6464]/10 border border-[#EF6464]/25 rounded-lg p-2.5 whitespace-pre-wrap break-words m-0 font-mono text-[11.5px] leading-relaxed">
                    {entry.error}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

export default ConsolePanel;
