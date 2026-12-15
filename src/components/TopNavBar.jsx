import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Clock,
  LogOut,
  Check,
  CheckCircle2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import BrandLogos from './BrandLogos';
import LotEmblem from './emblems/LotEmblem';
import { resolveTeamLot } from '../data/lotIdentities';
import { QUESTIONS } from '../data/questions';
import { QUESTION_STATUS } from '../firebase/progressService';
import { formatCountdown } from '../utils/timeUtils';

export default function TopNavBar({
  team,
  selectedQuestionId,
  onSelectQuestion,
  progressMap,
  completedCount,
  remainingMs,
  sessionStatus,
  runtimeStage,
  onLogout,
}) {
  const teamLot = resolveTeamLot(team);
  const isExpired = sessionStatus === 'time_expired' || remainingMs <= 0;
  const isAcceptedAll = sessionStatus === 'accepted';

  let timerContainerClass =
    'bg-[#0B0E14] border-white/[0.08] text-orange-300';
  let timerPulse = false;

  if (isAcceptedAll) {
    timerContainerClass =
      'bg-[#35C98B]/10 border-[#35C98B]/35 text-[#35C98B]';
  } else if (isExpired) {
    timerContainerClass =
      'bg-[#EF6464]/15 border-[#EF6464]/45 text-[#EF6464]';
  } else if (remainingMs < 60 * 1000) {
    timerContainerClass =
      'bg-[#EF6464]/15 border-[#EF6464]/50 text-[#EF6464]';
    timerPulse = true;
  } else if (remainingMs < 5 * 60 * 1000) {
    timerContainerClass =
      'bg-orange-400/15 border-orange-400/55 text-orange-300';
    timerPulse = true;
  } else if (remainingMs < 10 * 60 * 1000) {
    timerContainerClass =
      'bg-orange-400/10 border-orange-400/45 text-orange-300';
  }

  const [isFullscreen, setIsFullscreen] = useState(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        await document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // Ignore fullscreen API errors
    }
  };

  return (
    <header className="h-14 shrink-0 bg-[#050608] border-b border-white/[0.08] px-3 sm:px-4 flex items-center justify-between gap-3 z-30">
      {/* LEFT: Python Clash + DEXUS Logos */}
      <div className="flex items-center gap-2.5 shrink-0">
        <BrandLogos size="sm" variant="dark" />
        <div className="leading-tight hidden sm:block">
          <div className="text-[13px] font-bold tracking-tight text-[#F8F9FA] whitespace-nowrap">
            PYTHON CLASH
          </div>
          <div className="text-[9px] font-semibold tracking-widest uppercase text-orange-300/80 flex items-center gap-1.5">
            <span>DEXUS ARENA</span>
            <span
              title={
                runtimeStage === 'ready'
                  ? 'Python Runtime Ready'
                  : 'Initializing Python'
              }
              className={`w-1.5 h-1.5 rounded-full ${
                runtimeStage === 'ready'
                  ? 'bg-[#35C98B]'
                  : runtimeStage === 'error'
                    ? 'bg-[#EF6464]'
                    : 'bg-orange-400 animate-pulse'
              }`}
            />
          </div>
        </div>
      </div>

      {/* CENTRE: 5 Question Navigation Items */}
      <nav
        aria-label="Competition questions"
        className="hidden lg:flex items-center gap-1 px-1.5 py-1 rounded-full bg-[#0B0E14] border border-white/[0.08] overflow-x-auto max-w-full"
      >
        {QUESTIONS.map((q) => {
          const isActive = q.questionId === selectedQuestionId;
          const isAccepted =
            progressMap[q.questionId]?.accepted ||
            progressMap[q.questionId]?.status === QUESTION_STATUS.ACCEPTED;

          return (
            <button
              key={q.questionId}
              type="button"
              onClick={() => onSelectQuestion(q.questionId)}
              className={`relative px-2.5 xl:px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-orange-400/15 text-orange-300 border border-orange-400/50'
                  : isAccepted
                    ? 'text-[#35C98B] hover:bg-white/[0.04] border border-transparent'
                    : 'text-zinc-400 hover:text-[#F8F9FA] hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full text-[10px] font-mono font-bold flex items-center justify-center ${
                  isAccepted
                    ? 'bg-[#35C98B]/20 text-[#35C98B]'
                    : isActive
                      ? 'bg-gradient-to-r from-orange-400 to-amber-400 text-[#050608]'
                      : 'bg-[#050608] text-zinc-400'
                }`}
              >
                {isAccepted ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : q.number}
              </span>
              <span>{q.shortTitle}</span>
            </button>
          );
        })}
      </nav>

      {/* RIGHT: Countdown Timer + Completion + Team + Logout */}
      <div className="flex items-center gap-2 shrink-0">
        <motion.div
          animate={timerPulse ? { opacity: [1, 0.72, 1] } : { opacity: 1 }}
          transition={
            timerPulse
              ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }
              : {}
          }
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border font-mono text-xs sm:text-[13px] font-semibold tabular-nums ${timerContainerClass}`}
          title="Remaining competition time"
        >
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>{isExpired && !isAcceptedAll ? '00:00:00' : formatCountdown(remainingMs)}</span>
        </motion.div>

        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-white/[0.08] text-xs font-semibold tabular-nums">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#35C98B]" />
          <span className="text-[#F8F9FA]">
            {completedCount}/{QUESTIONS.length}
          </span>
        </div>

        <div className="flex items-center gap-2 px-2 sm:px-2.5 py-1 rounded-lg bg-[#0B0E14] border border-white/[0.08] max-w-[140px] sm:max-w-[205px]">
          <LotEmblem lot={teamLot} size={24} className="shrink-0" />
          <span className="text-xs font-medium text-[#F8F9FA] truncate hidden sm:inline">
            {team.teamName}
          </span>
        </div>

        <button
          type="button"
          onClick={handleToggleFullscreen}
          title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          className="hidden sm:inline-flex items-center justify-center p-1.5 rounded-lg text-zinc-400 hover:text-white bg-[#0B0E14] hover:bg-white/[0.06] border border-white/[0.08] transition-colors cursor-pointer"
        >
          {isFullscreen ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onLogout}
          title="Logout"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-white bg-[#0B0E14] hover:bg-white/[0.06] border border-white/[0.08] transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
