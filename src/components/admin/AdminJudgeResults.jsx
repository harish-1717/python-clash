import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileJson,
  History,
  Lock,
  RefreshCw,
  Sliders,
  Trophy,
  X,
} from 'lucide-react';
import {
  fetchAllJudgeEvaluationsByTeam,
  fetchDexusEventResults,
  fetchFinalWinners,
  fetchJudgeConfig,
  fetchTeamProgressForJudging,
  saveJudgeConfig,
  syncJudgeRosterFromTeams,
} from '../../firebase/judgeService';
import {
  PYTHON_CLASH_EVENT_ID,
  resolveTeamDexusPoints,
} from '../../utils/dexusPoints';
import {
  OFFICIAL_RESULTS_FILENAME,
  buildOfficialResultsExport,
} from '../../utils/officialResultsExport';
import {
  QUESTION_COMPLEXITY_RUBRIC,
  calculateTeamEvaluationTotals,
  computeFifthQuestionCompletionMs,
  rankTeamsForJudging,
} from '../../utils/judgeScoring';
import { formatIST, toMillisSafe } from '../../utils/timeUtils';
import LotEmblem from '../emblems/LotEmblem';
import { resolveTeamLot } from '../../data/lotIdentities';

const PAGE_SIZE = 15;

export default function AdminJudgeResults({
  adminUser,
  teams,
  finalsMap = {},
  sessionsMap = {},
}) {
  const [config, setConfig] = useState({
    maxScore: 100,
    allowIncompleteScoring: false,
    allowJudgeScoreEdit: true,
    configured: false,
  });
  const [allowEdit, setAllowEdit] = useState(true);
  const [savingCfg, setSavingCfg] = useState(false);
  const [syncingRoster, setSyncingRoster] = useState(false);
  const [cfgMsg, setCfgMsg] = useState('');

  const [evaluationsByTeam, setEvaluationsByTeam] = useState({});
  const [cachedProgressByTeam, setCachedProgressByTeam] = useState({});
  const [finalWinners, setFinalWinners] = useState(null);
  const [dexusEventResults, setDexusEventResults] = useState(null);
  const [selectedDetailRow, setSelectedDetailRow] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [officialExportFeedback, setOfficialExportFeedback] = useState(null);

  const loadResults = useCallback(async () => {
    setError('');
    try {
      const [cfg, evals, winners, eventResults] = await Promise.all([
        fetchJudgeConfig(),
        fetchAllJudgeEvaluationsByTeam(),
        fetchFinalWinners(),
        fetchDexusEventResults(),
      ]);
      setConfig(cfg);
      setAllowEdit(cfg.allowJudgeScoreEdit);
      setEvaluationsByTeam(evals);
      setFinalWinners(winners);
      setDexusEventResults(eventResults);
    } catch (err) {
      setError(err?.message || 'Failed to load judging results.');
    }
  }, []);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingCfg(true);
    setCfgMsg('');
    setError('');
    try {
      await saveJudgeConfig({
        maxScore: 100,
        allowIncompleteScoring: false,
        allowJudgeScoreEdit: allowEdit,
        adminUser,
      });
      await syncJudgeRosterFromTeams(teams, adminUser);
      setCfgMsg('Judging settings saved and judge roster synced.');
    } catch (err) {
      setError(err?.message || 'Failed to save judging settings.');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleManualSync = async () => {
    setSyncingRoster(true);
    setCfgMsg('');
    setError('');
    try {
      const count = await syncJudgeRosterFromTeams(teams, adminUser);
      setCfgMsg(`Synced ${count} team(s) to the privacy-safe judge roster.`);
    } catch (err) {
      setError(err?.message || 'Roster sync failed.');
    } finally {
      setSyncingRoster(false);
    }
  };

  const rankedRows = useMemo(() => {
    const entries = teams.map((team) => {
      const teamId = team.teamId || team.id;
      const evalDoc = evaluationsByTeam[teamId] || null;
      const finalReport = finalsMap[teamId] || null;
      const cachedProg = cachedProgressByTeam[teamId] || null;

      // Derive progress from already-loaded finalSubmissions or cached on-demand fetch (0 extra reads)
      let progressByQ = cachedProg?.progressByQ || {};
      if (
        Object.keys(progressByQ).length === 0 &&
        Array.isArray(finalReport?.questions)
      ) {
        progressByQ = {};
        for (const fq of finalReport.questions) {
          progressByQ[fq.questionId] = {
            accepted: Boolean(fq.accepted),
            passedTestCases: fq.passedTestCases ?? 0,
            totalTestCases: fq.totalTestCases ?? 25,
            acceptedAtMs: toMillisSafe(fq.acceptedAt),
            lastSubmittedAtMs: toMillisSafe(fq.lastSubmittedAt),
          };
        }
      }

      const totals = calculateTeamEvaluationTotals(evalDoc, progressByQ);
      const completionMeta = computeFifthQuestionCompletionMs(progressByQ);

      return {
        teamId,
        teamName: team.teamName || teamId,
        lot: resolveTeamLot(team),
        college: team.college || '',
        programme: team.programme || '',
        acceptedCount:
          cachedProg?.acceptedCount ??
          finalReport?.completedQuestions ??
          (evalDoc?.perQuestion
            ? Object.values(evalDoc.perQuestion).filter((q) => q?.accepted)
                .length
            : 0),
        allFiveCompleted:
          cachedProg?.allFiveCompleted ??
          evalDoc?.allFiveCompleted ??
          completionMeta.allFiveCompleted,
        fifthCompletionAtMs:
          cachedProg?.fifthCompletionAtMs ??
          evalDoc?.fifthCompletionAtMs ??
          completionMeta.fifthCompletionAtMs,
        scoringStatus: evalDoc?.scoringStatus || 'not_started',
        testCaseTotal: evalDoc?.testCaseTotal ?? totals.testCaseTotal,
        timeComplexityTotal:
          evalDoc?.timeComplexityTotal ?? totals.timeComplexityTotal,
        spaceComplexityTotal:
          evalDoc?.spaceComplexityTotal ?? totals.spaceComplexityTotal,
        explanationTotal: evalDoc?.explanationTotal ?? totals.explanationTotal,
        totalScore:
          evalDoc && typeof evalDoc.score === 'number' ? evalDoc.score : null,
        dexusAward: resolveTeamDexusPoints({
          eventResults: dexusEventResults,
          finalWinners,
          teamId,
        }),
        totals,
        evaluation: evalDoc,
        progressByQ,
      };
    });

    return rankTeamsForJudging(entries);
  }, [
    teams,
    finalsMap,
    cachedProgressByTeam,
    evaluationsByTeam,
    dexusEventResults,
    finalWinners,
  ]);

  const totalPages = Math.max(1, Math.ceil(rankedRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return rankedRows.slice(start, start + PAGE_SIZE);
  }, [rankedRows, safePage]);

  const handleOpenDetail = async (row) => {
    setSelectedDetailRow(row);
    if (!cachedProgressByTeam[row.teamId] && !row.evaluation?.perQuestion) {
      try {
        const prog = await fetchTeamProgressForJudging(row.teamId, {
          isAdmin: true,
        });
        setCachedProgressByTeam((prev) => ({ ...prev, [row.teamId]: prog }));
      } catch {
        // ignore
      }
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'Rank',
      'Team Name',
      'College',
      'Test Cases (/50)',
      'Time Complexity (/20)',
      'Space Complexity (/10)',
      'Explanation (/20)',
      'Python Clash Total (/100)',
      'Prize',
      'Overall DEXUS Points',
      '5th Question Completion (IST)',
      'Judging Status',
    ];
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csvRows = [headers.map(escape).join(',')];

    for (const r of rankedRows) {
      csvRows.push(
        [
          r.rank ?? '—',
          r.teamName,
          r.college || '—',
          r.testCaseTotal,
          r.timeComplexityTotal,
          r.spaceComplexityTotal,
          r.explanationTotal,
          r.totalScore ?? '—',
          r.dexusAward?.prize || '—',
          r.dexusAward?.points ?? 0,
          r.allFiveCompleted && r.fifthCompletionAtMs
            ? formatIST(r.fifthCompletionAtMs)
            : 'Incomplete',
          r.scoringStatus === 'completed'
            ? 'Completed'
            : r.scoringStatus === 'in_progress'
              ? 'In Progress'
              : 'Not Started',
        ]
          .map(escape)
          .join(',')
      );
    }

    const blob = new Blob([csvRows.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `python-clash-judging-results-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    const firstAward = resolveTeamDexusPoints({
      eventResults: dexusEventResults,
      finalWinners,
      teamId: finalWinners?.firstPlace?.teamId,
    });
    const secondAward = resolveTeamDexusPoints({
      eventResults: dexusEventResults,
      finalWinners,
      teamId: finalWinners?.secondPlace?.teamId,
    });

    const payload = {
      eventId: PYTHON_CLASH_EVENT_ID,
      exportedAt: new Date().toISOString(),
      winnersFinalized: Boolean(finalWinners?.finalized),
      finalWinners,
      overallDexusPoints: dexusEventResults || (finalWinners?.finalized
        ? {
            eventId: PYTHON_CLASH_EVENT_ID,
            firstPlace: {
              ...finalWinners.firstPlace,
              prize: 'First Prize',
              points: firstAward?.points ?? 20,
            },
            secondPlace: {
              ...finalWinners.secondPlace,
              prize: 'Second Prize',
              points: secondAward?.points ?? 10,
            },
          }
        : null),
      scoreboard: rankedRows.map((r) => ({
        rank: r.rank,
        teamId: r.teamId,
        teamName: r.teamName,
        college: r.college,
        testCaseTotal: r.testCaseTotal,
        timeComplexityTotal: r.timeComplexityTotal,
        spaceComplexityTotal: r.spaceComplexityTotal,
        explanationTotal: r.explanationTotal,
        totalScore: r.totalScore,
        prize: r.dexusAward?.prize || null,
        overallDexusPoints: r.dexusAward?.points ?? 0,
        fifthCompletionAtMs: r.fifthCompletionAtMs,
        scoringStatus: r.scoringStatus,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `python-clash-judging-results-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isFinalized = Boolean(finalWinners?.finalized);
  const completedCount = rankedRows.filter(
    (r) => r.scoringStatus === 'completed'
  ).length;

  const officialExportPreview = useMemo(
    () =>
      buildOfficialResultsExport({
        teams,
        rankedRows,
        evaluationsByTeam,
        finalWinners,
        dexusEventResults,
        maxScore: config.maxScore,
      }),
    [
      teams,
      rankedRows,
      evaluationsByTeam,
      finalWinners,
      dexusEventResults,
      config.maxScore,
    ]
  );

  const handleExportOfficialJSON = () => {
    const nowIso = new Date().toISOString();
    const result = buildOfficialResultsExport({
      teams,
      rankedRows,
      evaluationsByTeam,
      finalWinners,
      dexusEventResults,
      maxScore: config.maxScore,
      exportedAt: nowIso,
    });

    if (!result.valid) {
      setOfficialExportFeedback({
        type: 'error',
        message: result.errors.join(' '),
        warnings: result.warnings,
      });
      return;
    }

    const blob = new Blob([JSON.stringify(result.payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = OFFICIAL_RESULTS_FILENAME;
    a.click();
    URL.revokeObjectURL(url);

    setOfficialExportFeedback({
      type: 'success',
      message: `Exported ${result.summary.totalTeams} team(s) to ${OFFICIAL_RESULTS_FILENAME} (${result.summary.resultStatus}).`,
      warnings: result.warnings,
      exportedAt: result.summary.exportedAt,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header + Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#F8F9FA]">
            Python Clash – Results &amp; Judging
          </h2>
          <p className="text-xs text-zinc-400">
            Official 100-mark evaluations, automatic ranking, and confirmed
            winners.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadResults}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/10 text-xs font-semibold text-zinc-300 hover:text-orange-300 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportJSON}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/10 text-xs font-semibold text-zinc-300 hover:text-orange-300 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-[#EF6464]/10 border border-[#EF6464]/35 p-3.5 text-xs text-[#EF6464] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Official Event Results Export (Schema v1 for Central DEXUS Registration) */}
      <div className="rounded-2xl bg-[#0B0E14] border border-white/[0.08] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FileJson className="w-4 h-4 text-orange-400" />
              <h3 className="text-sm font-bold text-[#F8F9FA]">
                Official Event Results Export
              </h3>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                  officialExportPreview.summary.resultStatus === 'confirmed'
                    ? 'bg-[#35C98B]/15 text-[#35C98B] border-[#35C98B]/30'
                    : 'bg-amber-400/15 text-amber-300 border-amber-400/30'
                }`}
              >
                {officialExportPreview.summary.resultStatus === 'confirmed'
                  ? 'Confirmed'
                  : 'Pending'}
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              Standardized schema v1 JSON containing all registered teams,
              members, finalized judge scores, and DEXUS overall points for{' '}
              <code className="text-zinc-300">{OFFICIAL_RESULTS_FILENAME}</code>.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportOfficialJSON}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-[#050608] text-xs font-extrabold hover:brightness-110 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Complete Results (JSON)
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#050608] border border-white/[0.06] px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Total Teams
            </div>
            <div className="text-lg font-black font-mono text-[#F8F9FA]">
              {officialExportPreview.summary.totalTeams}
            </div>
          </div>
          <div className="rounded-xl bg-[#050608] border border-white/[0.06] px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              First-Prize Winners
            </div>
            <div className="text-lg font-black font-mono text-amber-300">
              {officialExportPreview.summary.firstPrizeCount}
            </div>
          </div>
          <div className="rounded-xl bg-[#050608] border border-white/[0.06] px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Second-Prize Winners
            </div>
            <div className="text-lg font-black font-mono text-zinc-200">
              {officialExportPreview.summary.secondPrizeCount}
            </div>
          </div>
          <div className="rounded-xl bg-[#050608] border border-white/[0.06] px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Export Timestamp (IST)
            </div>
            <div className="text-xs font-mono font-bold text-zinc-300 mt-1 truncate">
              {formatIST(
                officialExportFeedback?.exportedAt ||
                  officialExportPreview.summary.exportedAt
              )}
            </div>
          </div>
        </div>

        {!officialExportPreview.valid && (
          <div className="rounded-xl bg-[#EF6464]/10 border border-[#EF6464]/35 p-3 text-xs text-[#EF6464] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">
                Data integrity check failed — confirmed export blocked:
              </div>
              <ul className="list-disc list-inside mt-1 space-y-0.5">
                {officialExportPreview.errors.map((errMsg, idx) => (
                  <li key={idx}>{errMsg}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {officialExportPreview.valid &&
          officialExportPreview.warnings.length > 0 && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3 text-xs text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
              <span>{officialExportPreview.warnings.join(' ')}</span>
            </div>
          )}

        {officialExportFeedback && (
          <div
            className={`rounded-xl border p-3 text-xs flex items-center gap-2 ${
              officialExportFeedback.type === 'success'
                ? 'bg-[#35C98B]/10 border-[#35C98B]/30 text-[#35C98B]'
                : 'bg-[#EF6464]/10 border-[#EF6464]/35 text-[#EF6464]'
            }`}
          >
            {officialExportFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{officialExportFeedback.message}</span>
          </div>
        )}
      </div>

      {/* A. Final Winners + D. Winner Confirmation Status */}
      <div className="rounded-2xl bg-[#0B0E14] border border-white/[0.08] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-orange-400" />
            <h3 className="text-sm font-bold text-[#F8F9FA]">
              Official Winners &amp; Confirmation Status
            </h3>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
              isFinalized
                ? 'bg-[#35C98B]/15 text-[#35C98B] border-[#35C98B]/30'
                : 'bg-orange-400/15 text-orange-300 border-orange-400/30'
            }`}
          >
            {isFinalized ? (
              <>
                <Lock className="w-3 h-3" />
                Winners Confirmed &amp; Locked
              </>
            ) : (
              <>
                <Clock className="w-3 h-3" />
                Awaiting Winner Confirmation ({completedCount}/
                {rankedRows.length} scored)
              </>
            )}
          </span>
        </div>

        {isFinalized ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  label: 'First Prize',
                  data: finalWinners.firstPlace,
                  points:
                    resolveTeamDexusPoints({
                      eventResults: dexusEventResults,
                      finalWinners,
                      teamId: finalWinners.firstPlace?.teamId,
                    })?.points ?? 20,
                  tone: 'border-amber-400/45 bg-gradient-to-br from-amber-500/12 to-[#050608]',
                  badge: 'bg-amber-400/15 text-amber-300 border-amber-400/35',
                  pointsTone:
                    'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
                },
                {
                  label: 'Second Prize',
                  data: finalWinners.secondPlace,
                  points:
                    resolveTeamDexusPoints({
                      eventResults: dexusEventResults,
                      finalWinners,
                      teamId: finalWinners.secondPlace?.teamId,
                    })?.points ?? 10,
                  tone: 'border-zinc-400/35 bg-gradient-to-br from-zinc-400/10 to-[#050608]',
                  badge: 'bg-white/[0.08] text-zinc-200 border-white/15',
                  pointsTone:
                    'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
                },
              ].map((w) => (
                <div
                  key={w.label}
                  className={`rounded-xl border p-4 space-y-3 ${w.tone}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${w.badge}`}
                    >
                      {w.label}
                    </span>
                    <span className="font-mono text-sm font-black text-orange-300">
                      {w.data?.score ?? '—'} / 100
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <LotEmblem
                        lot={resolveTeamLot(w.data)}
                        size={40}
                        className="shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-lg font-extrabold text-[#F8F9FA] truncate">
                          {w.data?.teamName || '—'}
                        </div>
                        <div className="text-xs text-zinc-400">
                          5th-Q Completion:{' '}
                          {w.data?.fifthCompletionAtMs
                            ? formatIST(w.data.fifthCompletionAtMs)
                            : '—'}
                        </div>
                      </div>
                    </div>

                    <div
                      className={`shrink-0 rounded-xl border px-3 py-2 text-right ${w.pointsTone}`}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wider opacity-90">
                        Overall DEXUS Points
                      </div>
                      <div className="font-mono text-lg font-black leading-tight">
                        +{w.points} pts
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Official Event Competition Points Table */}
            <div className="rounded-xl border border-white/[0.08] overflow-hidden bg-[#050608]">
              <div className="px-4 py-2.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2 bg-[#090C10]">
                <span className="text-xs font-bold text-[#F8F9FA]">
                  Overall DEXUS Points Allocation ({PYTHON_CLASH_EVENT_ID})
                </span>
                <span className="text-[11px] text-zinc-400">
                  Separate from Python Clash judging score (/100)
                </span>
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    <th className="py-2.5 px-4">Team</th>
                    <th className="py-2.5 px-4">Prize</th>
                    <th className="py-2.5 px-4 text-right">
                      Overall DEXUS Points
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {[
                    {
                      team: finalWinners.firstPlace,
                      prize: 'First Prize',
                      points:
                        resolveTeamDexusPoints({
                          eventResults: dexusEventResults,
                          finalWinners,
                          teamId: finalWinners.firstPlace?.teamId,
                        })?.points ?? 20,
                    },
                    {
                      team: finalWinners.secondPlace,
                      prize: 'Second Prize',
                      points:
                        resolveTeamDexusPoints({
                          eventResults: dexusEventResults,
                          finalWinners,
                          teamId: finalWinners.secondPlace?.teamId,
                        })?.points ?? 10,
                    },
                  ].map((item) => (
                    <tr key={item.prize}>
                      <td className="py-2.5 px-4 font-bold text-[#F8F9FA]">
                        {item.team?.teamName || '—'}
                      </td>
                      <td className="py-2.5 px-4 text-zinc-300">
                        {item.prize}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-black text-emerald-300">
                        {item.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl bg-[#050608] border border-white/[0.06] px-4 py-2.5 text-xs text-zinc-400 flex flex-wrap items-center justify-between gap-2">
              <span>
                Confirmed by{' '}
                <strong className="text-zinc-200">
                  {finalWinners.judgeName || finalWinners.judgeEmail || 'Judge'}
                </strong>
              </span>
              <span className="font-mono">
                {finalWinners.clientSubmittedAt
                  ? formatIST(finalWinners.clientSubmittedAt)
                  : ''}
              </span>
            </div>
          </div>
        ) : (
          <div className="rounded-xl bg-[#050608] border border-white/[0.06] p-4 text-xs text-zinc-400">
            Judges have not published the official First and Second Place
            winners yet. Live scores and automatic rankings appear below as
            judges save evaluations.
          </div>
        )}
      </div>

      {/* B. Complete Team Scoreboard */}
      <div className="rounded-2xl bg-[#0B0E14] border border-white/[0.08] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-2 bg-[#090C10]">
          <div>
            <h3 className="text-sm font-bold text-[#F8F9FA]">
              Complete Team Scoreboard
            </h3>
            <p className="text-xs text-zinc-400">
              Click any team to inspect all 5 question evaluations, complexity
              marks, and judge remarks.
            </p>
          </div>
        </div>

        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] text-[10px] font-bold uppercase tracking-wider text-zinc-500 bg-[#050608]">
                <th className="py-3 px-3">Rank</th>
                <th className="py-3 px-3">Team</th>
                <th className="py-3 px-3">College</th>
                <th className="py-3 px-3 text-right">Test (/50)</th>
                <th className="py-3 px-3 text-right">Time (/20)</th>
                <th className="py-3 px-3 text-right">Space (/10)</th>
                <th className="py-3 px-3 text-right">Expl. (/20)</th>
                <th className="py-3 px-3 text-right">Total (/100)</th>
                <th className="py-3 px-3 text-right">Overall DEXUS Pts</th>
                <th className="py-3 px-3">Completion Time</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {paginatedRows.map((r) => (
                <tr
                  key={r.teamId}
                  onClick={() => handleOpenDetail(r)}
                  className="hover:bg-white/[0.03] cursor-pointer transition-colors"
                >
                  <td className="py-3 px-3 font-mono font-extrabold text-orange-300">
                    {r.rank ? `#${r.rank}` : '—'}
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <LotEmblem lot={r.lot} size={24} className="shrink-0" />
                      <span className="font-bold text-[#F8F9FA]">
                        {r.teamName}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-zinc-400 max-w-[160px] truncate">
                    {r.college || '—'}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-zinc-200">
                    {r.testCaseTotal}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-zinc-200">
                    {r.timeComplexityTotal}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-zinc-200">
                    {r.spaceComplexityTotal}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-zinc-200">
                    {r.explanationTotal}
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-black text-orange-300">
                    {r.totalScore !== null ? r.totalScore : '—'}
                  </td>
                  <td className="py-3 px-3 text-right font-mono">
                    {r.dexusAward ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                        +{r.dexusAward.points}
                      </span>
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                  </td>
                  <td className="py-3 px-3 font-mono text-zinc-400 whitespace-nowrap">
                    {r.allFiveCompleted && r.fifthCompletionAtMs
                      ? formatIST(r.fifthCompletionAtMs)
                      : 'Incomplete'}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        r.scoringStatus === 'completed'
                          ? 'bg-[#35C98B]/15 text-[#35C98B] border-[#35C98B]/30'
                          : r.scoringStatus === 'in_progress'
                            ? 'bg-orange-400/15 text-orange-300 border-orange-400/30'
                            : 'bg-white/[0.05] text-zinc-400 border-white/10'
                      }`}
                    >
                      {r.scoringStatus === 'completed'
                        ? 'Completed'
                        : r.scoringStatus === 'in_progress'
                          ? 'In Progress'
                          : 'Not Started'}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenDetail(r);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-orange-500/20 text-[11px] font-semibold text-zinc-200 cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile / Tablet Scoreboard Cards */}
        <div className="lg:hidden divide-y divide-white/[0.06]">
          {paginatedRows.map((r) => (
            <div
              key={r.teamId}
              onClick={() => handleOpenDetail(r)}
              className="p-4 space-y-2.5 hover:bg-white/[0.02] cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono font-extrabold text-sm text-orange-300">
                    {r.rank ? `#${r.rank}` : '—'}
                  </span>
                  <LotEmblem lot={r.lot} size={28} className="shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#F8F9FA] truncate">
                      {r.teamName}
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate">
                      {r.college || '—'}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono font-black text-base text-orange-300">
                    {r.totalScore !== null ? `${r.totalScore}/100` : '—'}
                  </div>
                  {r.dexusAward && (
                    <div className="text-[10px] font-mono font-bold text-emerald-300">
                      Overall DEXUS: +{r.dexusAward.points} pts
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-[11px] font-mono bg-[#050608] rounded-lg p-2 border border-white/[0.06]">
                <div>T: {r.testCaseTotal}/50</div>
                <div>Tm: {r.timeComplexityTotal}/20</div>
                <div>Sp: {r.spaceComplexityTotal}/10</div>
                <div>Ex: {r.explanationTotal}/20</div>
              </div>
            </div>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-white/[0.08] flex items-center justify-between text-xs text-zinc-400 bg-[#090C10]">
            <span>
              Page <strong className="text-white">{safePage}</strong> of{' '}
              <strong className="text-white">{totalPages}</strong> (
              {rankedRows.length} teams)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg bg-[#050608] border border-white/10 text-zinc-300 hover:text-white disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg bg-[#050608] border border-white/10 text-zinc-300 hover:text-white disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Judge Configuration & Roster Sync (locked once winners finalized) */}
      <form
        onSubmit={handleSaveConfig}
        className="rounded-2xl bg-[#0B0E14] border border-white/[0.08] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-orange-400" />
            <h3 className="text-sm font-bold text-[#F8F9FA]">
              Judge Portal Controls &amp; Roster Sync
            </h3>
          </div>
          <button
            type="button"
            disabled={syncingRoster}
            onClick={handleManualSync}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#050608] border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${syncingRoster ? 'animate-spin' : ''}`}
            />
            Sync {teams.length} Teams to Judge Roster
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              disabled={isFinalized}
              checked={allowEdit}
              onChange={(e) => setAllowEdit(e.target.checked)}
              className="rounded border-white/20 bg-[#050608]"
            />
            <span>
              Allow judges to edit finalized scores before winner confirmation
            </span>
          </label>

          <button
            type="submit"
            disabled={savingCfg || isFinalized}
            className="px-4 py-2 rounded-xl bg-orange-500 text-[#050608] text-xs font-extrabold hover:brightness-110 disabled:opacity-45 cursor-pointer"
          >
            {savingCfg ? 'Saving...' : 'Save Settings'}
          </button>
        </div>

        {cfgMsg && (
          <div className="text-xs text-[#35C98B] flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{cfgMsg}</span>
          </div>
        )}
      </form>

      {/* C. Individual Team Score Details Modal */}
      {selectedDetailRow && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Score details for ${selectedDetailRow.teamName}`}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-3xl max-h-[88vh] rounded-2xl bg-[#0B0E14] border border-white/15 flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3 bg-[#090C10]">
              <div className="flex items-center gap-3 min-w-0">
                <LotEmblem
                  lot={selectedDetailRow.lot}
                  size={34}
                  className="shrink-0"
                />
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-[#F8F9FA] truncate">
                    {selectedDetailRow.teamName} — Score Breakdown
                  </h3>
                  <p className="text-xs text-zinc-400 truncate">
                    {selectedDetailRow.college || 'College not specified'} ·{' '}
                    Total:{' '}
                    <strong className="text-orange-300 font-mono">
                      {selectedDetailRow.totalScore ?? '—'} / 100
                    </strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetailRow(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                aria-label="Close details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {/* All 5 Questions */}
              <div className="space-y-2.5">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  Question-by-Question Evaluation
                </h4>
                {QUESTION_COMPLEXITY_RUBRIC.map((r) => {
                  const q =
                    selectedDetailRow.evaluation?.perQuestion?.[r.questionId] ||
                    selectedDetailRow.totals?.perQuestion?.[r.questionId] ||
                    {};
                  return (
                    <div
                      key={r.questionId}
                      className="rounded-xl bg-[#050608] border border-white/[0.08] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-bold text-sm text-[#F8F9FA]">
                          Q{r.number}. {r.title}
                        </div>
                        <div className="font-mono font-extrabold text-orange-300">
                          {q.questionTotal ?? 0} / 16
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                        <div>
                          Tests: {q.passedCases ?? 0}/{q.totalCases ?? 25} (
                          {q.testMarks ?? 0}/10)
                        </div>
                        <div>
                          Time: {q.timeMarks ?? 0}/4{' '}
                          {q.observedTime ? `(${q.observedTime})` : ''}
                        </div>
                        <div>
                          Space: {q.spaceMarks ?? 0}/2{' '}
                          {q.observedSpace ? `(${q.observedSpace})` : ''}
                        </div>
                      </div>
                      {(q.timeRemarks || q.remarks) && (
                        <div className="text-zinc-400 pt-1 border-t border-white/[0.06]">
                          Remarks: {[q.timeRemarks, q.remarks].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Overall Participant Explanation */}
              <div className="rounded-xl bg-[#050608] border border-white/[0.08] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Overall Participant Explanation (20 Marks)
                  </h4>
                  <span className="font-mono font-bold text-orange-300">
                    {selectedDetailRow.explanationTotal} / 20
                  </span>
                </div>
                {selectedDetailRow.evaluation?.explanation?.overall === undefined &&
                  (selectedDetailRow.evaluation?.explanation?.approach !== undefined ||
                    selectedDetailRow.evaluation?.explanation?.complexity !== undefined ||
                    selectedDetailRow.evaluation?.explanation?.edgeCases !== undefined) && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px] text-zinc-400">
                      <div>
                        Approach:{' '}
                        {selectedDetailRow.evaluation?.explanation?.approach ?? '—'}
                        /10
                      </div>
                      <div>
                        Complexity:{' '}
                        {selectedDetailRow.evaluation?.explanation?.complexity ??
                          '—'}
                        /5
                      </div>
                      <div>
                        Edge Cases:{' '}
                        {selectedDetailRow.evaluation?.explanation?.edgeCases ??
                          '—'}
                        /5
                      </div>
                    </div>
                  )}
                {selectedDetailRow.evaluation?.explanation?.overallFeedback && (
                  <p className="text-zinc-300 pt-1">
                    <strong>Feedback:</strong>{' '}
                    {selectedDetailRow.evaluation.explanation.overallFeedback}
                  </p>
                )}
                {selectedDetailRow.evaluation?.explanation?.privateRemarks && (
                  <p className="text-zinc-400">
                    <strong>Private Remarks:</strong>{' '}
                    {selectedDetailRow.evaluation.explanation.privateRemarks}
                  </p>
                )}
              </div>

              {/* Audit History */}
              {Array.isArray(selectedDetailRow.evaluation?.history) &&
                selectedDetailRow.evaluation.history.length > 0 && (
                  <div className="rounded-xl bg-[#050608] border border-white/[0.08] p-4 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      <History className="w-3.5 h-3.5" />
                      Audit History
                    </div>
                    <div className="space-y-1 text-[11px] text-zinc-400 font-mono">
                      {selectedDetailRow.evaluation.history.map((h, i) => (
                        <div key={i}>
                          {h.action} · {h.score}/100 by {h.updatedByName} (
                          {formatIST(h.updatedAt)})
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
