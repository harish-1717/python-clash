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
          className="self-start min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-50 shadow-2xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Teams
        </button>

        <div className="text-xs font-mono text-slate-600">
          Finalized Scores:{' '}
          <strong
            className={
              allScoresFinalized ? 'text-emerald-700' : 'text-orange-600'
            }
          >
            {finalizedTeams.length} / {rankedRows.length}
          </strong>
        </div>
      </div>

      {/* Automatic Ranking Leaderboard */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              Automatic Team Ranking
            </h2>
            <p className="text-xs text-slate-500">
              Sorted by: (1) Higher Total Score / 100 → (2) Earlier 5th-Question
              Completion Time → (3) Tie flagged for Judge Decision
            </p>
          </div>
          {anyTieNeedsDecision && (
            <span className="self-start sm:self-center inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-800">
              <AlertTriangle className="w-3.5 h-3.5" />
              Tie Detected — Judge Decision Required
            </span>
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-50/70">
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Team</th>
                <th className="py-3 px-4">Total Score</th>
                <th className="py-3 px-4">5th-Q Completion</th>
                <th className="py-3 px-4">Questions</th>
                <th className="py-3 px-4">Scoring Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rankedRows.map((row) => (
                <tr key={row.teamId} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 font-mono font-extrabold text-sm">
                    {row.rank ? (
                      <span
                        className={
                          row.rank <= 2 ? 'text-orange-600' : 'text-slate-700'
                        }
                      >
                        #{row.rank}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                    {row.tieNeedsJudgeDecision && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-bold">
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
                        <div className="font-bold text-slate-900">
                          {row.teamName}
                        </div>
                        {row.college && (
                          <div className="text-[11px] text-slate-500">
                            {row.college}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono font-extrabold text-sm text-orange-600">
                    {row.totalScore !== null ? `${row.totalScore} / 100` : '—'}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-700">
                    {row.allFiveCompleted && row.fifthCompletionAtMs ? (
                      formatIST(row.fifthCompletionAtMs)
                    ) : (
                      <span className="text-slate-400">Not all 5 completed</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        row.allFiveCompleted
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {row.acceptedCount}/5 Accepted
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        row.scoringStatus === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : row.scoringStatus === 'in_progress'
                            ? 'bg-orange-50 text-orange-700 border-orange-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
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
        <div className="md:hidden divide-y divide-slate-100">
          {rankedRows.map((row) => (
            <div key={row.teamId} className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono font-extrabold text-sm text-orange-600">
                    {row.rank ? `#${row.rank}` : '—'}
                  </span>
                  <LotEmblem
                    lot={resolveTeamLot(row)}
                    size={28}
                    className="shrink-0"
                  />
                  <span className="font-bold text-sm text-slate-900 truncate">
                    {row.teamName}
                  </span>
                </div>
                <span className="font-mono font-extrabold text-sm text-orange-600 shrink-0">
                  {row.totalScore !== null ? `${row.totalScore}/100` : '—'}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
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
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-4 sm:p-6 space-y-5">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">
            Select First &amp; Second Place Winners
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Default suggestions follow the automatic ranking, but judges must
            explicitly review and confirm both positions.
          </p>
        </div>

        {!allScoresFinalized && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs sm:text-sm text-amber-800 flex items-start gap-2.5">
            <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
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
              accent: 'border-amber-300 bg-amber-50/50',
              badge: 'bg-amber-100 text-amber-800 border-amber-300',
            },
            {
              slot: 'SECOND PLACE WINNER',
              value: secondPlaceId,
              onChange: onChangeSecondPlace,
              selectedTeam: secondTeam,
              otherTeamId: firstPlaceId,
              accent: 'border-slate-300 bg-slate-50/80',
              badge: 'bg-slate-200/70 text-slate-700 border-slate-300',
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
                className="w-full min-h-[48px] px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-base sm:text-sm font-semibold text-slate-900 focus:outline-none focus:border-orange-500 cursor-pointer"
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
                <div className="rounded-xl bg-white border border-slate-200 p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <LotEmblem
                      lot={resolveTeamLot(box.selectedTeam)}
                      size={34}
                      className="shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">
                        {box.selectedTeam.teamName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Auto Rank #{box.selectedTeam.rank ?? '—'} ·{' '}
                        {box.selectedTeam.acceptedCount}/5 Qs
                      </div>
                    </div>
                  </div>
                  <div className="font-mono text-base font-black text-orange-600 shrink-0">
                    {box.selectedTeam.totalScore} / 100
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Override Warning */}
        {overrodeAutoRank && (
          <div className="rounded-xl bg-orange-50 border border-orange-200 p-3.5 text-xs sm:text-sm text-orange-800 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-orange-600" />
            <span>
              <strong>Ranking Order Notice:</strong> Your selected winners
              differ from the automatic ranking order (#1{' '}
              {autoFirst?.teamName}, #2 {autoSecond?.teamName}). Please confirm
              this is intentional before publishing.
            </span>
          </div>
        )}

        {!validation.valid && (firstPlaceId || secondPlaceId) && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{validation.error}</span>
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-slate-200">
          <button
            type="button"
            disabled={!canConfirm}
            onClick={onProceedToConfirm}
            className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-extrabold shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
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
