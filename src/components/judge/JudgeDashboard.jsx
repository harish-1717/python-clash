import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileEdit,
  Search,
  Trophy,
  Sparkles,
} from 'lucide-react';
import LotEmblem from '../emblems/LotEmblem';
import { resolveTeamLot } from '../../data/lotIdentities';

function getScoringBadge(status) {
  if (status === 'completed') {
    return {
      label: 'Completed',
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  if (status === 'in_progress') {
    return {
      label: 'In Progress',
      className: 'bg-orange-50 text-orange-700 border-orange-200',
    };
  }
  return {
    label: 'Not Started',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
  };
}

export default function JudgeDashboard({
  teamRows,
  onSelectTeam,
  onGoToRanking,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const prefersReduced = useReducedMotion();

  const stats = useMemo(() => {
    const total = teamRows.length;
    const completed = teamRows.filter(
      (r) => r.scoringStatus === 'completed'
    ).length;
    const inProgress = teamRows.filter(
      (r) => r.scoringStatus === 'in_progress'
    ).length;
    const notStarted = Math.max(0, total - completed - inProgress);
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, inProgress, notStarted, pct };
  }, [teamRows]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return teamRows.filter((row) => {
      if (statusFilter !== 'all' && row.scoringStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        row.teamName.toLowerCase().includes(q) ||
        (row.college || '').toLowerCase().includes(q)
      );
    });
  }, [teamRows, searchTerm, statusFilter]);

  return (
    <motion.div
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      {/* Overview + Progress */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-[10px] font-bold uppercase tracking-widest text-orange-700">
              <Sparkles className="w-3 h-3" />
              100-Mark Evaluation Rubric
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
              Registered Teams &amp; Scoring Status
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Test Cases (50) + Time Complexity (20) + Space Complexity (10) +
              Overall Explanation (20) = 100 Marks
            </p>
          </div>

          <button
            type="button"
            onClick={onGoToRanking}
            className="w-full sm:w-auto min-h-[48px] shrink-0 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-extrabold shadow-xs transition-colors cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
            <span>Ranking &amp; Winner Selection</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Stat Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            {
              label: 'Total Teams',
              value: stats.total,
              icon: ClipboardCheck,
              tone: 'text-slate-900',
            },
            {
              label: 'Completed',
              value: stats.completed,
              icon: CheckCircle2,
              tone: 'text-emerald-600',
            },
            {
              label: 'In Progress',
              value: stats.inProgress,
              icon: FileEdit,
              tone: 'text-orange-600',
            },
            {
              label: 'Not Started',
              value: stats.notStarted,
              icon: Clock,
              tone: 'text-slate-500',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {item.label}
                  </div>
                  <div className={`text-2xl font-black font-mono mt-0.5 ${item.tone}`}>
                    {item.value}
                  </div>
                </div>
                <Icon className={`w-5 h-5 shrink-0 opacity-85 ${item.tone}`} />
              </div>
            );
          })}
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Overall Judging Progress</span>
            <span className="font-mono font-bold text-orange-700">
              {stats.completed} / {stats.total} completed ({stats.pct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 border border-slate-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-orange-600 transition-all duration-500"
              style={{ width: `${stats.pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by team name or college..."
            className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 shadow-2xs"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'not_started', label: 'Not Started' },
            { id: 'in_progress', label: 'In Progress' },
            { id: 'completed', label: 'Completed' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                statusFilter === f.id
                  ? 'bg-orange-50 border-orange-300 text-orange-700'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Team List */}
      {filteredRows.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-2 shadow-xs">
          <p className="text-sm font-semibold text-slate-700">
            {teamRows.length === 0
              ? 'No teams found in the judge roster yet.'
              : 'No teams match your search or filter.'}
          </p>
          {teamRows.length === 0 && (
            <p className="text-xs text-slate-500">
              Ask an administrator to open the Admin Portal and sync the
              registered teams to the judge roster.
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredRows.map((row) => {
            const badge = getScoringBadge(row.scoringStatus);
            const hasScore = typeof row.totalScore === 'number';
            return (
              <div
                key={row.teamId}
                className="rounded-xl bg-white border border-slate-200 hover:border-orange-300 p-4 flex flex-col justify-between gap-4 shadow-2xs transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <LotEmblem
                      lot={resolveTeamLot(row)}
                      size={38}
                      className="shrink-0"
                    />
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-slate-900 truncate">
                        {row.teamName}
                      </h2>
                      <p className="text-xs text-slate-500 truncate">
                        {row.college || 'College not specified'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    {row.timeExpired && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        Time Expired
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Solved
                    </div>
                    <div className="font-mono font-bold text-slate-800 mt-0.5">
                      {row.acceptedCount}/5 Qs
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Test Marks
                    </div>
                    <div className="font-mono font-bold text-slate-800 mt-0.5">
                      {row.verifiedTestCaseTotal} / 50
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Total Score
                    </div>
                    <div
                      className={`font-mono font-extrabold mt-0.5 ${
                        hasScore ? 'text-orange-600' : 'text-slate-400'
                      }`}
                    >
                      {hasScore ? `${row.totalScore} / 100` : '— / 100'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectTeam(row.teamId)}
                  className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-slate-50 hover:bg-orange-600 hover:text-white active:bg-orange-700 active:text-white border border-slate-200 hover:border-orange-600 text-sm font-bold text-slate-800 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>
                    {row.scoringStatus === 'completed'
                      ? 'Review / Edit Evaluation'
                      : row.scoringStatus === 'in_progress'
                        ? 'Resume Draft Evaluation'
                        : 'Open Scoring Sheet'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
