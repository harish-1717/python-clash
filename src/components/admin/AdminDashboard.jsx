import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Terminal,
  LogOut,
  Search,
  ChevronRight,
  AlertCircle,
  Users,
  Trophy,
} from 'lucide-react';
import { subscribeAdminDashboardData } from '../../firebase/adminService';
import { syncJudgeRosterFromTeams } from '../../firebase/judgeService';
import { formatIST } from '../../utils/timeUtils';
import AdminTeamDetail from './AdminTeamDetail';
import AdminJudgeResults from './AdminJudgeResults';
import BrandLogos from '../BrandLogos';
import LotEmblem from '../emblems/LotEmblem';
import { resolveTeamLot } from '../../data/lotIdentities';

export default function AdminDashboard({ adminUser, roleName, onLogout }) {
  const [activeTab, setActiveTab] = useState('teams');
  const [teams, setTeams] = useState([]);
  const [sessionsMap, setSessionsMap] = useState({});
  const [finalsMap, setFinalsMap] = useState({});
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedTeamId, setSelectedTeamId] = useState(null);

  useEffect(() => {
    const unsubscribe = subscribeAdminDashboardData({
      onTeams: setTeams,
      onSessions: setSessionsMap,
      onFinalSubmissions: setFinalsMap,
      onError: (err) => setError(err?.message || 'Firestore read error'),
    });
    return () => unsubscribe();
  }, []);

  const rosterSyncedCountRef = useRef(0);

  useEffect(() => {
    if (teams.length > 0 && rosterSyncedCountRef.current !== teams.length) {
      rosterSyncedCountRef.current = teams.length;
      syncJudgeRosterFromTeams(teams, adminUser).catch(() => {});
    }
  }, [teams, adminUser]);

  const rows = useMemo(() => {
    return teams.map((team) => {
      const teamId = team.teamId || team.id;
      const session = sessionsMap[teamId] || null;
      const finalReport = finalsMap[teamId] || null;

      let statusKey = 'not_started';
      let statusLabel = 'Not Started';

      if (finalReport) {
        statusKey = finalReport.finalStatus;
        statusLabel =
          finalReport.finalStatus === 'accepted'
            ? 'Accepted'
            : 'Time Expired';
      } else if (session) {
        statusKey = session.status || 'active';
        statusLabel =
          session.status === 'accepted'
            ? 'Accepted'
            : session.status === 'time_expired'
              ? 'Time Expired'
              : 'In Progress';
      }

      const acceptedQuestions = finalReport
        ? finalReport.completedQuestions ?? 0
        : null;
      const totalPassedTests = finalReport
        ? finalReport.totalPassedTestCases ?? 0
        : null;

      return {
        teamId,
        team,
        session,
        finalReport,
        statusKey,
        statusLabel,
        acceptedQuestions,
        totalPassedTests,
        participantCount: Array.isArray(team.participants)
          ? team.participants.length
          : 0,
      };
    });
  }, [teams, sessionsMap, finalsMap]);

  const stats = useMemo(() => {
    const totalTeams = rows.length;
    const totalParticipants = rows.reduce(
      (sum, r) => sum + r.participantCount,
      0
    );
    const teamsStarted = rows.filter((r) => Boolean(r.session)).length;
    const teamsFinalized = rows.filter((r) => Boolean(r.finalReport)).length;
    const completedAllFive = rows.filter(
      (r) => r.finalReport?.completedQuestions === 5
    ).length;
    const timeExpired = rows.filter(
      (r) => r.statusKey === 'time_expired'
    ).length;
    const totalAcceptedQuestions = rows.reduce(
      (sum, r) => sum + (r.acceptedQuestions || 0),
      0
    );

    return {
      totalTeams,
      totalParticipants,
      teamsStarted,
      teamsFinalized,
      completedAllFive,
      timeExpired,
      totalAcceptedQuestions,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter === 'accepted' && r.statusKey !== 'accepted') return false;
      if (statusFilter === 'time_expired' && r.statusKey !== 'time_expired')
        return false;
      if (statusFilter === 'in_progress' && r.statusKey !== 'active')
        return false;
      if (
        statusFilter === 'completed_5' &&
        r.finalReport?.completedQuestions !== 5
      )
        return false;

      if (!q) return true;
      const participantMatch = (r.team.participants || []).some((p) =>
        (p.name || '').toLowerCase().includes(q)
      );
      return (
        (r.team.teamName || '').toLowerCase().includes(q) ||
        (r.team.college || '').toLowerCase().includes(q) ||
        (r.team.email || '').toLowerCase().includes(q) ||
        participantMatch
      );
    });
  }, [rows, searchQuery, statusFilter]);

  const selectedRow = useMemo(
    () => rows.find((r) => r.teamId === selectedTeamId) || null,
    [rows, selectedTeamId]
  );

  return (
    <div className="min-h-screen bg-[#050608] text-[#F8F9FA] flex flex-col">
      {/* Admin Top Header */}
      <header className="h-14 shrink-0 bg-[#050608] border-b border-white/[0.08] px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BrandLogos variant="dark" size="sm" />
          <div className="hidden sm:block">
            <div className="text-sm font-bold tracking-tight text-[#F8F9FA]">
              DEXUS PYTHON CLASH · ADMIN
            </div>
            <div className="text-[10px] text-orange-300/80">
              All timestamps in Asia/Kolkata (IST)
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-zinc-400 hidden sm:inline">
            {adminUser.email}
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#0B0E14] hover:bg-white/[0.06] border border-white/10 text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* Admin Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-3">
          {[
            { id: 'teams', label: 'Competition & Teams', icon: Users },
            { id: 'results', label: 'Python Clash – Results & Judging', icon: Trophy },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id !== 'teams') setSelectedTeamId(null);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500 text-[#050608]'
                    : 'bg-[#0B0E14] text-zinc-300 hover:text-white border border-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#EF6464]/10 border border-[#EF6464]/35 text-xs text-[#EF6464] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {activeTab === 'results' ? (
          <AdminJudgeResults
            adminUser={adminUser}
            teams={teams}
            finalsMap={finalsMap}
            sessionsMap={sessionsMap}
          />
        ) : selectedRow ? (
          <AdminTeamDetail
            row={selectedRow}
            onBack={() => setSelectedTeamId(null)}
          />
        ) : (
          <>
            {/* Compact Overview Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {[
                { label: 'Teams', value: stats.totalTeams },
                { label: 'Participants', value: stats.totalParticipants },
                { label: 'Started', value: stats.teamsStarted },
                { label: 'Finalized', value: stats.teamsFinalized },
                { label: 'Completed 5/5', value: stats.completedAllFive, accent: 'text-[#35C98B]' },
                { label: 'Time Expired', value: stats.timeExpired, accent: 'text-[#EF6464]' },
                { label: 'Accepted Qs', value: stats.totalAcceptedQuestions, accent: 'text-orange-300' },
              ].map((s) => (
                <div
                  key={s.label}
                  className="bg-[#0B0E14] border border-white/[0.08] rounded-xl px-4 py-3"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                    {s.label}
                  </div>
                  <div
                    className={`text-xl font-bold font-mono mt-1 ${
                      s.accent || 'text-[#F8F9FA]'
                    }`}
                  >
                    {s.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Search + Filter Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search team, participant, college, or email..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0B0E14] border border-white/10 focus:border-orange-400 text-xs text-[#F8F9FA] placeholder:text-[#9CA3AF]/60 outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'accepted', label: 'Accepted' },
                  { id: 'time_expired', label: 'Time Expired' },
                  { id: 'in_progress', label: 'In Progress' },
                  { id: 'completed_5', label: 'Completed 5/5' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer border ${
                      statusFilter === f.id
                        ? 'bg-orange-400/15 border-orange-400/50 text-orange-300'
                        : 'bg-[#0B0E14] border-white/10 text-[#9CA3AF] hover:text-[#F8F9FA]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Submissions Table */}
            <div className="bg-[#0B0E14] border border-white/[0.08] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#050608] text-[#9CA3AF] uppercase text-[10px]">
                    <tr>
                      <th className="px-4 py-3">Team</th>
                      <th className="px-4 py-3">College</th>
                      <th className="px-4 py-3">Programme</th>
                      <th className="px-4 py-3">Participants</th>
                      <th className="px-4 py-3">Accepted</th>
                      <th className="px-4 py-3">Tests Passed</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Start Time (IST)</th>
                      <th className="px-4 py-3">Final Upload (IST)</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={10}
                          className="px-4 py-8 text-center text-[#9CA3AF]"
                        >
                          No matching teams found.
                        </td>
                      </tr>
                    ) : (
                      filteredRows.map((r) => (
                        <tr
                          key={r.teamId}
                          onClick={() => setSelectedTeamId(r.teamId)}
                          className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                        >
                          <td className="px-4 py-3 font-semibold text-[#F8F9FA]">
                            <div className="flex items-center gap-2.5">
                              <LotEmblem
                                lot={resolveTeamLot(r.team)}
                                size={24}
                                className="shrink-0"
                              />
                              <span>{r.team.teamName}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[#9CA3AF]">
                            {r.team.college}
                          </td>
                          <td className="px-4 py-3 text-[#9CA3AF]">
                            {r.team.programme}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#F8F9FA]">
                            {r.participantCount}
                          </td>
                          <td className="px-4 py-3 font-mono text-orange-300">
                            {r.acceptedQuestions !== null
                              ? `${r.acceptedQuestions}/5`
                              : '—'}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#F8F9FA]">
                            {r.totalPassedTests !== null
                              ? r.totalPassedTests
                              : '—'}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                r.statusKey === 'accepted'
                                  ? 'bg-[#35C98B]/15 text-[#35C98B]'
                                  : r.statusKey === 'time_expired'
                                    ? 'bg-[#EF6464]/15 text-[#EF6464]'
                                    : r.statusKey === 'active'
                                      ? 'bg-orange-400/15 text-orange-300'
                                      : 'bg-[#050608] text-[#9CA3AF]'
                              }`}
                            >
                              {r.statusLabel}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[#9CA3AF] whitespace-nowrap font-mono">
                            {formatIST(
                              r.finalReport?.startedAt || r.session?.startedAt
                            )}
                          </td>
                          <td className="px-4 py-3 text-[#9CA3AF] whitespace-nowrap font-mono">
                            {formatIST(
                              r.finalReport?.finalizedAt ||
                                r.session?.finalizedAt
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
