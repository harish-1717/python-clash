import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Trophy,
  Sliders,
  RefreshCw,
  CheckCircle2,
  Clock,
  History,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  fetchAllJudgeScores,
  fetchFinalWinners,
  fetchJudgeConfig,
  saveJudgeConfig,
  syncJudgeRosterFromTeams,
} from '../../firebase/judgeService';
import { formatIST } from '../../utils/timeUtils';
import LotEmblem from '../emblems/LotEmblem';
import { resolveTeamLot } from '../../data/lotIdentities';

export default function AdminJudgeResults({ adminUser, teams }) {
  const [config, setConfig] = useState({
    maxScore: 100,
    allowIncompleteScoring: false,
    allowJudgeScoreEdit: true,
    configured: false,
  });
  const [maxScoreInput, setMaxScoreInput] = useState('100');
  const [allowIncomplete, setAllowIncomplete] = useState(false);
  const [allowEdit, setAllowEdit] = useState(true);
  const [savingCfg, setSavingCfg] = useState(false);
  const [syncingRoster, setSyncingRoster] = useState(false);
  const [cfgMsg, setCfgMsg] = useState('');

  const [allScores, setAllScores] = useState([]);
  const [finalWinners, setFinalWinners] = useState(null);
  const [error, setError] = useState('');

  const loadResults = useCallback(async () => {
    setError('');
    const [cfg, scores, winners] = await Promise.all([
      fetchJudgeConfig(),
      fetchAllJudgeScores(),
      fetchFinalWinners(),
    ]);
    setConfig(cfg);
    setMaxScoreInput(String(cfg.maxScore));
    setAllowIncomplete(cfg.allowIncompleteScoring);
    setAllowEdit(cfg.allowJudgeScoreEdit);
    setAllScores(scores);
    setFinalWinners(winners);
  }, []);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  // Keep privacy-safe judgeRoster synced whenever admin opens this view
  useEffect(() => {
    if (Array.isArray(teams) && teams.length > 0) {
      syncJudgeRosterFromTeams(teams, adminUser).catch(() => {});
    }
  }, [teams, adminUser]);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingCfg(true);
    setCfgMsg('');
    setError('');
    try {
      await saveJudgeConfig({
        maxScore: Number(maxScoreInput),
        allowIncompleteScoring: allowIncomplete,
        allowJudgeScoreEdit: allowEdit,
        adminUser,
      });
      await syncJudgeRosterFromTeams(teams, adminUser);
      setCfgMsg('Scoring settings saved and judge roster synced.');
    } catch (err) {
      setError(err?.message || 'Failed to save scoring settings.');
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

  const uniqueJudges = useMemo(() => {
    const map = new Map();
    for (const s of allScores) {
      if (!map.has(s.judgeUid)) {
        map.set(s.judgeUid, s.judgeName || s.judgeEmail || s.judgeUid);
      }
    }
    return map;
  }, [allScores]);

  const teamResultRows = useMemo(() => {
    const byTeam = {};
    for (const s of allScores) {
      if (!byTeam[s.teamId]) byTeam[s.teamId] = [];
      byTeam[s.teamId].push(s);
    }

    const mapped = teams.map((team) => {
      const teamId = team.teamId || team.id;
      const records = byTeam[teamId] || [];
      // Show individual judge scores if multiple judges; use latest/average only for display sort if needed
      const latestRecord =
        records.length > 0
          ? records.reduce((a, b) =>
              (b.clientUpdatedAt || '') > (a.clientUpdatedAt || '') ? b : a
            )
          : null;

      return {
        teamId,
        teamName: team.teamName || teamId,
        participants: Array.isArray(team.participants) ? team.participants : [],
        records,
        primaryScore: latestRecord ? latestRecord.score : null,
        scoredByCount: records.length,
      };
    });

    mapped.sort((a, b) => {
      if (a.primaryScore === null && b.primaryScore === null) {
        return a.teamName.localeCompare(b.teamName);
      }
      if (a.primaryScore === null) return 1;
      if (b.primaryScore === null) return -1;
      if (b.primaryScore !== a.primaryScore) return b.primaryScore - a.primaryScore;
      return a.teamName.localeCompare(b.teamName);
    });

    return mapped.map((row, idx) => ({
      ...row,
      rank: row.primaryScore !== null ? idx + 1 : '—',
    }));
  }, [teams, allScores]);

  const teamLotById = useMemo(() => {
    const map = {};
    for (const t of teams) {
      const id = t.teamId || t.id;
      if (id) map[id] = resolveTeamLot(t);
    }
    return map;
  }, [teams]);

  const scoredTeamsCount = useMemo(
    () => teamResultRows.filter((r) => r.scoredByCount > 0).length,
    [teamResultRows]
  );

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-xl bg-[#EF6464]/10 border border-[#EF6464]/35 text-xs text-[#EF6464] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Admin Scoring Configuration */}
      <form
        onSubmit={handleSaveConfig}
        className="bg-[#0B0E14] border border-white/[0.08] rounded-2xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-orange-400" />
            <h2 className="text-sm font-bold text-[#F8F9FA]">
              Judge Scoring Configuration
            </h2>
          </div>
          <button
            type="button"
            disabled={syncingRoster}
            onClick={handleManualSync}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-zinc-200 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${syncingRoster ? 'animate-spin' : ''}`}
            />
            Sync Judge Roster
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Maximum Score
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={maxScoreInput}
              onChange={(e) => setMaxScoreInput(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#050608] border border-white/15 text-sm font-mono text-white focus:border-orange-400 outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-zinc-200 cursor-pointer py-2">
            <input
              type="checkbox"
              checked={allowIncomplete}
              onChange={(e) => setAllowIncomplete(e.target.checked)}
              className="w-4 h-4 accent-orange-400"
            />
            Allow winner selection with unscored teams
          </label>

          <label className="flex items-center gap-2.5 text-xs text-zinc-200 cursor-pointer py-2">
            <input
              type="checkbox"
              checked={allowEdit}
              onChange={(e) => setAllowEdit(e.target.checked)}
              className="w-4 h-4 accent-orange-400"
            />
            Allow judges to edit saved scores
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs text-emerald-400">{cfgMsg}</span>
          <button
            type="submit"
            disabled={savingCfg}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500 text-[#050608] text-xs font-bold hover:brightness-105 cursor-pointer disabled:opacity-50"
          >
            {savingCfg && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Save Configuration
          </button>
        </div>
      </form>

      {/* A. Overall Competition Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: 'Registered Teams', value: teams.length },
          { label: 'Teams Scored', value: scoredTeamsCount },
          { label: 'Judges Scored', value: uniqueJudges.size },
          {
            label: 'Winner Status',
            value: finalWinners?.finalized ? 'Finalized' : 'Pending',
            accent: finalWinners?.finalized
              ? 'text-[#35C98B]'
              : 'text-orange-300',
          },
          {
            label: '1st Place',
            value: finalWinners?.firstPlace?.teamName || '—',
            accent: 'text-orange-300',
          },
          {
            label: '2nd Place',
            value: finalWinners?.secondPlace?.teamName || '—',
          },
          {
            label: '3rd Place',
            value: finalWinners?.thirdPlace?.teamName || '—',
          },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-[#0B0E14] border border-white/[0.08] rounded-xl px-4 py-3"
          >
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
              {item.label}
            </div>
            <div
              className={`text-sm sm:text-base font-bold mt-1 truncate ${
                item.accent || 'text-[#F8F9FA]'
              }`}
            >
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* C. Winner Announcement Table */}
      <div className="bg-[#0B0E14] border border-white/[0.08] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-orange-400" />
            <h3 className="text-sm font-bold text-[#F8F9FA]">
              Official Winner Announcement
            </h3>
          </div>
          {finalWinners?.finalized ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#35C98B] font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Finalized by {finalWinners.judgeName} ·{' '}
              {formatIST(
                finalWinners.submittedAt || finalWinners.clientSubmittedAt
              )}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
              <Clock className="w-3.5 h-3.5" />
              Awaiting judge winner confirmation
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#050608] border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-zinc-400">
                <th className="py-3 px-4">Position</th>
                <th className="py-3 px-4">Team Name</th>
                <th className="py-3 px-4 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {[
                {
                  pos: 'First Place',
                  data: finalWinners?.firstPlace,
                  pill: 'bg-amber-400/15 text-amber-300 border-amber-400/40',
                },
                {
                  pos: 'Second Place',
                  data: finalWinners?.secondPlace,
                  pill: 'bg-slate-400/15 text-slate-200 border-slate-400/40',
                },
                {
                  pos: 'Third Place',
                  data: finalWinners?.thirdPlace,
                  pill: 'bg-orange-400/15 text-orange-300 border-orange-400/40',
                },
              ].map((w) => (
                <tr key={w.pos}>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${w.pill}`}
                    >
                      {w.pos}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-bold text-[#F8F9FA]">
                    {w.data ? (
                      <div className="flex items-center gap-2.5">
                        <LotEmblem
                          lot={
                            w.data.lot ||
                            teamLotById[w.data.teamId] ||
                            resolveTeamLot(w.data)
                          }
                          size={30}
                          className="shrink-0"
                        />
                        <span>{w.data.teamName}</span>
                      </div>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-orange-300">
                    {w.data?.score ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* B. Complete Team Results Table (With Participant Details — Admin Only) */}
      <div className="bg-[#0B0E14] border border-white/[0.08] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.08]">
          <h3 className="text-sm font-bold text-[#F8F9FA]">
            Complete Team &amp; Participant Results
          </h3>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Includes full participant registration details (visible to
            administrators only).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#050608] border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-zinc-400">
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Team Name</th>
                <th className="py-3 px-4">Participants</th>
                <th className="py-3 px-4">Score</th>
                <th className="py-3 px-4">Judge Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {teamResultRows.map((row) => (
                <tr key={row.teamId} className="align-top">
                  <td className="py-3 px-4 font-mono font-bold text-zinc-300">
                    {row.rank}
                  </td>
                  <td className="py-3 px-4 font-bold text-[#F8F9FA]">
                    <div className="flex items-center gap-2.5">
                      <LotEmblem
                        lot={teamLotById[row.teamId] || resolveTeamLot(row)}
                        size={26}
                        className="shrink-0"
                      />
                      <span>{row.teamName}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 space-y-1">
                    {row.participants.length === 0 ? (
                      <span className="text-zinc-500">No participants</span>
                    ) : (
                      row.participants.map((p, idx) => (
                        <div
                          key={p.participantId || idx}
                          className="text-zinc-300"
                        >
                          <span className="font-semibold text-white">
                            {p.name}
                          </span>
                          {p.mobile ? ` · ${p.mobile}` : ''}
                          {p.individualProgramme
                            ? ` · ${p.individualProgramme}`
                            : ''}
                        </div>
                      ))
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-orange-300">
                    {row.records.length === 0 ? (
                      '—'
                    ) : (
                      <div className="space-y-1">
                        {row.records.map((r) => (
                          <div key={r.id}>
                            {r.score} / {config.maxScore}
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {row.records.length > 0 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#35C98B]/15 text-[#35C98B] border border-[#35C98B]/30 font-semibold">
                        Scored ({row.records.length})
                      </span>
                    ) : (
                      <span className="inline-flex px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700">
                        Pending
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* D. Separate Judge Score Records & Audit Trail */}
      <div className="bg-[#0B0E14] border border-white/[0.08] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center gap-2">
          <History className="w-4 h-4 text-orange-400" />
          <h3 className="text-sm font-bold text-[#F8F9FA]">
            Judge Score Records &amp; Audit History ({allScores.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#050608] border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-zinc-400">
                <th className="py-3 px-4">Judge</th>
                <th className="py-3 px-4">Team</th>
                <th className="py-3 px-4">Score</th>
                <th className="py-3 px-4">Edited</th>
                <th className="py-3 px-4">Timestamp (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {allScores.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-6 px-4 text-center text-zinc-500"
                  >
                    No judge scores submitted yet.
                  </td>
                </tr>
              ) : (
                allScores.map((rec) => (
                  <tr key={rec.id}>
                    <td className="py-3 px-4 font-semibold text-zinc-200">
                      {rec.judgeName || rec.judgeEmail || rec.judgeUid}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#F8F9FA]">
                      <div className="flex items-center gap-2">
                        <LotEmblem
                          lot={teamLotById[rec.teamId] || resolveTeamLot(rec)}
                          size={22}
                          className="shrink-0"
                        />
                        <span>{rec.teamName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-orange-300">
                      {rec.score}
                    </td>
                    <td className="py-3 px-4">
                      {rec.edited ? (
                        <span className="text-amber-300">
                          Yes (Original: {rec.originalScore})
                        </span>
                      ) : (
                        <span className="text-zinc-500">No</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-zinc-400">
                      {formatIST(rec.updatedAt || rec.clientUpdatedAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
