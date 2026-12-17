import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Clock,
  LogOut,
  Check,
  CheckCircle2,
  Maximize2,
  Minimize2,
  FileText,
} from 'lucide-react';
import BrandLogos from './BrandLogos';
import LotEmblem from './emblems/LotEmblem';
import { resolveTeamLot } from '../data/lotIdentities';
import { QUESTIONS } from '../data/questions';
import { QUESTION_STATUS } from '../firebase/progressService';
import { formatCountdown } from '../utils/timeUtils';

export default function TopNavBar({
  team,
  currentQuestion,
  selectedQuestionId,
  onSelectQuestion,
  progressMap,
  completedCount,
  remainingMs,
  sessionStatus,
  runtimeStage,
  descriptionOpen,
  onToggleDescription,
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
    <header className="h-14 shrink-0 bg-[#050608] border-b border-white/[0.08] px-3 sm:px-4 flex items-center justify-between gap-2.5 z-50">
      {/* LEFT: Logos + Always-Visible Active Question Title */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <BrandLogos size="sm" variant="dark" />
          <span
            title={
              runtimeStage === 'ready'
                ? 'Python Runtime Ready'
                : 'Initializing Python'
            }
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              runtimeStage === 'ready'
                ? 'bg-[#35C98B]'
                : runtimeStage === 'error'
                  ? 'bg-[#EF6464]'
                  : 'bg-orange-400 animate-pulse'
            }`}
          />
        </div>

        <div className="h-5 w-px bg-white/10 hidden sm:block shrink-0" />

        <div className="min-w-0 flex items-center gap-2">
          <span className="px-1.5 py-0.5 rounded bg-orange-400/15 border border-orange-400/35 text-[10px] font-mono font-bold text-orange-300 shrink-0">
            Q{currentQuestion?.number || 1}
          </span>
          <h1
            title={currentQuestion?.title}
            className="text-xs sm:text-sm font-semibold text-[#F8F9FA] truncate max-w-[140px] sm:max-w-[230px] xl:max-w-[300px]"
          >
            {currentQuestion?.title || 'Python Clash'}
          </h1>
        </div>
      </div>

      {/* CENTRE: Compact 1-5 Question Switcher + Description Drawer Toggle */}
      <div className="hidden md:flex items-center gap-2 shrink-0">
        <nav
          aria-label="Competition questions"
          className="flex items-center gap-1 px-1.5 py-1 rounded-lg bg-[#0B0E14] border border-white/[0.08]"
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
                title={`Q${q.number}: ${q.title}`}
                onClick={() => onSelectQuestion(q.questionId)}
                className={`h-6 px-2 rounded-md text-[11px] font-mono font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-orange-400 to-amber-400 text-[#050608]'
                    : isAccepted
                      ? 'bg-[#35C98B]/15 text-[#35C98B] hover:bg-[#35C98B]/25'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                {isAccepted && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                <span>Q{q.number}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onToggleDescription}
          aria-expanded={descriptionOpen}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
            descriptionOpen
              ? 'bg-orange-400/15 border-orange-400/60 text-orange-300'
              : 'bg-[#0B0E14] hover:bg-white/[0.06] border-white/10 text-zinc-200'
          }`}
        >
          <FileText className="w-3.5 h-3.5 text-orange-400" />
          <span>Description</span>
        </button>
      </div>

      {/* RIGHT: Timer + Completion + Team + Description (mobile) + Fullscreen + Logout */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleDescription}
          aria-label="Toggle question description"
          className={`md:hidden inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
            descriptionOpen
              ? 'bg-orange-400/15 border-orange-400/60 text-orange-300'
              : 'bg-[#0B0E14] border-white/10 text-zinc-200'
          }`}
        >
          <FileText className="w-3.5 h-3.5 text-orange-400" />
        </button>

        <motion.div
          animate={timerPulse ? { opacity: [1, 0.72, 1] } : { opacity: 1 }}
          transition={
            timerPulse
              ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }
              : {}
          }
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-mono text-xs font-semibold tabular-nums ${timerContainerClass}`}
          title="Remaining competition time"
        >
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>
            {isExpired && !isAcceptedAll
              ? '00:00:00'
              : formatCountdown(remainingMs)}
          </span>
        </motion.div>

        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-white/[0.08] text-xs font-semibold tabular-nums">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#35C98B]" />
          <span className="text-[#F8F9FA]">
            {completedCount}/{QUESTIONS.length}
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-2 px-2 py-1 rounded-lg bg-[#0B0E14] border border-white/[0.08] max-w-[175px]">
          <LotEmblem lot={teamLot} size={22} className="shrink-0" />
          <span className="text-xs font-medium text-[#F8F9FA] truncate">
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
          <span className="hidden xl:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
