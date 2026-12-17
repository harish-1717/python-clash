import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Trophy,
} from 'lucide-react';
import LotEmblem from '../emblems/LotEmblem';
import { resolveTeamLot } from '../../data/lotIdentities';
import { formatIST } from '../../utils/timeUtils';
import { validateTwoWinnersSelection } from '../../utils/judgeValidation';

export default function JudgeWinnerSelection({
  rankedRows,
  firstPlaceId,
  secondPlaceId,
  tieBreakerNote,
  onChangeFirstPlace,
  onChangeSecondPlace,
  onChangeTieBreakerNote,
  onBackToDashboard,
  onProceedToConfirm,
}) {
  const [hasInitializedDefaults, setHasInitializedDefaults] = useState(false);

  const finalizedTeams = useMemo(
    () => rankedRows.filter((r) => r.scoringStatus === 'completed'),
    [rankedRows]
  );

  // Eligible teams for winner selection: all finalized teams (preferring 5/5 completed if available)
  const eligibleTeams = finalizedTeams;
  const incompleteScoringCount = rankedRows.length - finalizedTeams.length;
  const allScoresFinalized =
    rankedRows.length > 0 && incompleteScoringCount === 0;

  // Suggest #1 and #2 ranked teams by default without auto-finalizing
  useEffect(() => {
    if (
      !hasInitializedDefaults &&
      !firstPlaceId &&
      !secondPlaceId &&
      eligibleTeams.length >= 2
    ) {
      onChangeFirstPlace(eligibleTeams[0].teamId);
      onChangeSecondPlace(eligibleTeams[1].teamId);
      setHasInitializedDefaults(true);
    }
  }, [
    hasInitializedDefaults,
    firstPlaceId,
    secondPlaceId,
    eligibleTeams,
    onChangeFirstPlace,
    onChangeSecondPlace,
  ]);

  const firstTeam = useMemo(
    () => rankedRows.find((r) => r.teamId === firstPlaceId) || null,
    [rankedRows, firstPlaceId]
  );
  const secondTeam = useMemo(
    () => rankedRows.find((r) => r.teamId === secondPlaceId) || null,
    [rankedRows, secondPlaceId]
  );

  const autoFirst = eligibleTeams[0] || null;
  const autoSecond = eligibleTeams[1] || null;
  const overrodeAutoRank = Boolean(
    firstTeam &&
      secondTeam &&
      autoFirst &&
      autoSecond &&
      (firstTeam.teamId !== autoFirst.teamId ||
        secondTeam.teamId !== autoSecond.teamId)
  );

  const anyTieNeedsDecision = rankedRows.some((r) => r.tieNeedsJudgeDecision);

  const validation = validateTwoWinnersSelection({
    firstPlaceId,
    secondPlaceId,
  });

  const canConfirm = allScoresFinalized && validation.valid;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToDashboard}
          className="self-start inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B0E14] border border-white/10 text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Teams
        </button>

        <div className="text-xs font-mono text-zinc-400">
          Finalized Scores:{' '}
          <strong
            className={
              allScoresFinalized ? 'text-[#35C98B]' : 'text-orange-300'
            }
          >
            {finalizedTeams.length} / {rankedRows.length}
          </strong>
        </div>
      </div>

      {/* Automatic Ranking Leaderboard */}
      <div className="rounded-2xl bg-[#0B0E14] border border-white/[0.08] overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#090C10]">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#F8F9FA]">
              Automatic Team Ranking
            </h2>
            <p className="text-xs text-zinc-400">
              Sorted by: (1) Higher Total Score / 100 → (2) Earlier 5th-Question
              Completion Time → (3) Tie flagged for Judge Decision
            </p>
          </div>
          {anyTieNeedsDecision && (
            <span className="self-start sm:self-center inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-[11px] font-bold text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5" />
              Tie Detected — Judge Decision Required
            </span>
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] text-[10px] font-bold uppercase tracking-wider text-zinc-500 bg-[#050608]">
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Team</th>
                <th className="py-3 px-4">Total Score</th>
                <th className="py-3 px-4">5th-Q Completion</th>
                <th className="py-3 px-4">Questions</th>
                <th className="py-3 px-4">Scoring Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {rankedRows.map((row) => (
                <tr key={row.teamId} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-4 font-mono font-extrabold text-sm">
                    {row.rank ? (
                      <span
                        className={
                          row.rank <= 2 ? 'text-orange-300' : 'text-zinc-300'
                        }
                      >
                        #{row.rank}
                      </span>
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                    {row.tieNeedsJudgeDecision && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300 text-[10px] font-bold">
                        TIE
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <LotEmblem
                        lot={resolveTeamLot(row)}
                        size={28}
                        className="shrink-0"
                      />
                      <div>
                        <div className="font-bold text-[#F8F9FA]">
                          {row.teamName}
                        </div>
                        {row.college && (
                          <div className="text-[11px] text-zinc-500">
                            {row.college}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono font-extrabold text-sm text-orange-300">
                    {row.totalScore !== null ? `${row.totalScore} / 100` : '—'}
                  </td>
                  <td className="py-3 px-4 font-mono text-zinc-300">
                    {row.allFiveCompleted && row.fifthCompletionAtMs ? (
                      formatIST(row.fifthCompletionAtMs)
                    ) : (
                      <span className="text-zinc-500">Not all 5 completed</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        row.allFiveCompleted
                          ? 'bg-[#35C98B]/15 text-[#35C98B] border-[#35C98B]/30'
                          : 'bg-white/[0.05] text-zinc-400 border-white/10'
                      }`}
                    >
                      {row.acceptedCount}/5 Accepted
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        row.scoringStatus === 'completed'
                          ? 'bg-[#35C98B]/15 text-[#35C98B] border-[#35C98B]/30'
                          : row.scoringStatus === 'in_progress'
                            ? 'bg-orange-400/15 text-orange-300 border-orange-400/30'
                            : 'bg-white/[0.05] text-zinc-400 border-white/10'
                      }`}
                    >
                      {row.scoringStatus === 'completed'
                        ? 'Completed'
                        : row.scoringStatus === 'in_progress'
                          ? 'In Progress'
                          : 'Not Started'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-white/[0.06]">
          {rankedRows.map((row) => (
            <div key={row.teamId} className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono font-extrabold text-sm text-orange-300">
                    {row.rank ? `#${row.rank}` : '—'}
                  </span>
                  <LotEmblem
                    lot={resolveTeamLot(row)}
                    size={28}
                    className="shrink-0"
                  />
                  <span className="font-bold text-sm text-[#F8F9FA] truncate">
                    {row.teamName}
                  </span>
                </div>
                <span className="font-mono font-extrabold text-sm text-orange-300 shrink-0">
                  {row.totalScore !== null ? `${row.totalScore}/100` : '—'}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
                <span>{row.acceptedCount}/5 Qs accepted</span>
                <span>
                  {row.allFiveCompleted && row.fifthCompletionAtMs
                    ? formatIST(row.fifthCompletionAtMs)
                    : 'Incomplete'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* First & Second Place Manual Winner Selection */}
      <div className="rounded-2xl bg-[#0B0E14] border border-white/[0.08] p-4 sm:p-6 space-y-5">
        <div>
          <h2 className="text-lg font-extrabold text-[#F8F9FA]">
            Select First &amp; Second Place Winners
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Default suggestions follow the automatic ranking, but judges must
            explicitly review and confirm both positions.
          </p>
        </div>

        {!allScoresFinalized && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 p-3.5 text-xs sm:text-sm text-amber-200 flex items-start gap-2.5">
            <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
            <span>
              <strong>{incompleteScoringCount}</strong> team(s) still do not
              have a finalized score. Finalize all team scores before publishing
              winners.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              slot: 'FIRST PLACE WINNER',
              value: firstPlaceId,
              onChange: onChangeFirstPlace,
              selectedTeam: firstTeam,
              otherTeamId: secondPlaceId,
              accent: 'border-amber-400/45 bg-amber-500/[0.06]',
              badge: 'bg-amber-400/15 text-amber-300 border-amber-400/35',
            },
            {
              slot: 'SECOND PLACE WINNER',
              value: secondPlaceId,
              onChange: onChangeSecondPlace,
              selectedTeam: secondTeam,
              otherTeamId: firstPlaceId,
              accent: 'border-zinc-400/35 bg-white/[0.03]',
              badge: 'bg-white/[0.08] text-zinc-200 border-white/15',
            },
          ].map((box) => (
            <div
              key={box.slot}
              className={`rounded-xl border p-4 space-y-3.5 ${box.accent}`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${box.badge}`}
                >
                  <Trophy className="w-3 h-3" />
                  {box.slot}
                </span>
              </div>

              <select
                value={box.value || ''}
                onChange={(e) => box.onChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#050608] border border-white/15 text-sm font-semibold text-[#F8F9FA] focus:outline-none focus:border-orange-400/60 cursor-pointer"
              >
                <option value="">-- Select eligible team --</option>
                {eligibleTeams.map((t) => (
                  <option
                    key={t.teamId}
                    value={t.teamId}
                    disabled={t.teamId === box.otherTeamId}
                  >
                    #{t.rank ?? '—'} · {t.teamName} ({t.totalScore}/100)
                  </option>
                ))}
              </select>

              {box.selectedTeam && (
                <div className="rounded-xl bg-[#050608] border border-white/[0.08] p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <LotEmblem
                      lot={resolveTeamLot(box.selectedTeam)}
                      size={34}
                      className="shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F8F9FA] truncate">
                        {box.selectedTeam.teamName}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Auto Rank #{box.selectedTeam.rank ?? '—'} ·{' '}
                        {box.selectedTeam.acceptedCount}/5 Qs
                      </div>
                    </div>
                  </div>
                  <div className="font-mono text-base font-black text-orange-300 shrink-0">
                    {box.selectedTeam.totalScore} / 100
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Override Warning */}
        {overrodeAutoRank && (
          <div className="rounded-xl bg-orange-500/10 border border-orange-400/40 p-3.5 text-xs sm:text-sm text-orange-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-orange-300" />
            <span>
              <strong>Ranking Order Notice:</strong> Your selected winners
              differ from the automatic ranking order (#1{' '}
              {autoFirst?.teamName}, #2 {autoSecond?.teamName}). Please confirm
              this is intentional before publishing.
            </span>
          </div>
        )}

        {!validation.valid && (firstPlaceId || secondPlaceId) && (
          <div className="rounded-xl bg-[#EF6464]/10 border border-[#EF6464]/30 p-3 text-xs text-[#EF6464] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{validation.error}</span>
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-white/[0.08]">
          <button
            type="button"
            disabled={!canConfirm}
            onClick={onProceedToConfirm}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-[#050608] text-xs sm:text-sm font-extrabold hover:brightness-110 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Review &amp; Confirm Winners</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
