import React, { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  Users,
  XCircle,
  History,
} from 'lucide-react';
import { QUESTIONS } from '../../data/questions';
import { fetchAdminTeamDetail } from '../../firebase/adminService';
import { formatIST, formatCountdown } from '../../utils/timeUtils';
import LotEmblem from '../emblems/LotEmblem';
import { resolveTeamLot } from '../../data/lotIdentities';

export default function AdminTeamDetail({ row, onBack }) {
  const [loading, setLoading] = useState(true);
  const [attempts, setAttempts] = useState([]);
  const [progressByQ, setProgressByQ] = useState({});
  const [expandedQ, setExpandedQ] = useState(QUESTIONS[0].questionId);
  const [expandedAttemptId, setExpandedAttemptId] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchAdminTeamDetail(row.teamId)
      .then((data) => {
        if (!active) return;
        setAttempts(data.attempts);
        setProgressByQ(data.progressByQ);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [row.teamId]);

  const { team, session, finalReport } = row;

  // Build unified 5-question report preferring finalReport if finalized, else live progress
  const questionDetails = QUESTIONS.map((q) => {
    const finalQ = finalReport?.questions?.find(
      (item) => item.questionId === q.questionId
    );
    const liveQ = progressByQ[q.questionId];

    if (finalQ) {
      return { ...q, ...finalQ };
    }

    const isAccepted = Boolean(
      liveQ?.accepted || liveQ?.status === 'ACCEPTED'
    );
    return {
      questionId: q.questionId,
      questionTitle: q.title,
      difficulty: q.difficulty,
      finalCode: isAccepted
        ? liveQ?.acceptedCode || liveQ?.code || ''
        : liveQ?.code || '',
      status: liveQ?.status || 'NOT ATTEMPTED',
      totalSubmissionAttempts: liveQ?.totalSubmissionAttempts || 0,
      accepted: isAccepted,
      passedTestCases: liveQ?.passedTestCases ?? 0,
      totalTestCases: q.submissionTestCases.length,
      failedTestCaseNumber: liveQ?.failedTestCaseNumber ?? null,
      expectedOutput: liveQ?.expectedOutput ?? null,
      actualOutput: liveQ?.actualOutput ?? null,
      executionError: liveQ?.executionError ?? null,
      lastSubmittedAt: liveQ?.lastSubmittedAt || null,
      acceptedAt: liveQ?.acceptedAt || null,
    };
  });

  const elapsedLabel = finalReport?.elapsedTimeMs
    ? formatCountdown(finalReport.elapsedTimeMs)
    : session?.startedAt
      ? 'In progress'
      : '—';

  return (
    <div className="space-y-6">
      {/* Back + Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0B0E14] border border-white/10 text-xs font-medium text-[#F8F9FA] hover:bg-white/[0.06] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-orange-400" />
          Back to Team Submissions
        </button>

        <span className="text-xs font-mono text-[#9CA3AF]">
          teamId: <span className="text-[#F8F9FA]">{team.teamId}</span>
        </span>
      </div>

      {/* Team + Competition Metadata Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#0B0E14] border border-white/[0.08] rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-3">
            <LotEmblem
              lot={resolveTeamLot(team)}
              size={48}
              animated
              className="shrink-0"
            />
            <div>
              <h2 className="text-xs font-bold text-orange-300 uppercase tracking-wider">
                Team Details
              </h2>
              <div className="text-lg font-bold text-[#F8F9FA]">
                {team.teamName}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs pt-1">
            <div>
              <div className="text-[#9CA3AF]">Team Name</div>
              <div className="font-semibold text-[#F8F9FA] mt-0.5">
                {team.teamName}
              </div>
            </div>
            <div>
              <div className="text-[#9CA3AF]">Team ID</div>
              <div className="font-mono text-[#F8F9FA] mt-0.5">
                {team.teamId}
              </div>
            </div>
            <div>
              <div className="text-[#9CA3AF]">Email</div>
              <div className="text-[#F8F9FA] mt-0.5 break-all">
                {team.email}
              </div>
            </div>
            <div>
              <div className="text-[#9CA3AF]">College</div>
              <div className="text-[#F8F9FA] mt-0.5">{team.college}</div>
            </div>
            <div>
              <div className="text-[#9CA3AF]">Programme</div>
              <div className="text-[#F8F9FA] mt-0.5">{team.programme}</div>
            </div>
            <div>
              <div className="text-[#9CA3AF]">Firebase UID</div>
              <div className="font-mono text-[#F8F9FA] mt-0.5 break-all">
                {team.uid}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#0B0E14] border border-white/[0.08] rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-orange-300 uppercase tracking-wider flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Competition Details (IST)
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-[#9CA3AF]">Status</div>
              <div className="font-semibold text-[#F8F9FA] mt-0.5 uppercase">
                {row.statusLabel}
              </div>
            </div>
            <div>
              <div className="text-[#9CA3AF]">Finalization Reason</div>
              <div className="font-mono text-[#F8F9FA] mt-0.5">
                {finalReport?.finalizationReason ||
                  session?.finalizationReason ||
                  '—'}
              </div>
            </div>
            <div>
              <div className="text-[#9CA3AF]">Started At</div>
              <div className="text-[#F8F9FA] mt-0.5">
                {formatIST(finalReport?.startedAt || session?.startedAt)}
              </div>
            </div>
            <div>
              <div className="text-[#9CA3AF]">Deadline</div>
              <div className="text-[#F8F9FA] mt-0.5">
                {formatIST(finalReport?.deadlineAt || session?.deadlineAt)}
              </div>
            </div>
            <div>
              <div className="text-[#9CA3AF]">Finalized At</div>
              <div className="text-[#F8F9FA] mt-0.5">
                {formatIST(finalReport?.finalizedAt || session?.finalizedAt)}
              </div>
            </div>
            <div>
              <div className="text-[#9CA3AF]">Total Time Used</div>
              <div className="font-mono text-[#FFB703] mt-0.5">
                {elapsedLabel}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Participants Table */}
      <div className="bg-[#161B22] border border-[#9CA3AF]/20 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-[#9CA3AF]/15 flex items-center gap-2">
          <Users className="w-4 h-4 text-[#FFB703]" />
          <h2 className="text-sm font-bold text-[#F8F9FA]">
            Participants ({(team.participants || []).length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#090C10] text-[#9CA3AF] uppercase text-[10px]">
              <tr>
                <th className="px-5 py-2.5">Name</th>
                <th className="px-5 py-2.5">Participant ID</th>
                <th className="px-5 py-2.5">Mobile</th>
                <th className="px-5 py-2.5">Individual Programme</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#9CA3AF]/15">
              {(team.participants || []).map((p, idx) => (
                <tr key={p.participantId || idx}>
                  <td className="px-5 py-3 font-medium text-[#F8F9FA]">
                    {p.name}
                  </td>
                  <td className="px-5 py-3 font-mono text-[#9CA3AF]">
                    {p.participantId}
                  </td>
                  <td className="px-5 py-3 font-mono text-[#F8F9FA]">
                    {p.mobile}
                  </td>
                  <td className="px-5 py-3 text-[#FFB703]">
                    {p.individualProgramme}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Question-wise Results (Expandable with Monaco Code Viewer) */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-[#F8F9FA] uppercase tracking-wider">
          Question-Wise Results
        </h2>

        {loading ? (
          <div className="p-8 text-center text-xs text-[#9CA3AF] flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#FFB703]" />
            Loading question progress and submission history...
          </div>
        ) : (
          questionDetails.map((qItem, idx) => {
            const isOpen = expandedQ === qItem.questionId;
            return (
              <div
                key={qItem.questionId}
                className="bg-[#161B22] border border-[#9CA3AF]/20 rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedQ(isOpen ? null : qItem.questionId)
                  }
                  className="w-full px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-[#1C2128]/60 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    {qItem.accepted ? (
                      <CheckCircle2 className="w-4 h-4 text-[#35C98B]" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[#9CA3AF]" />
                    )}
                    <div>
                      <span className="text-xs font-bold text-[#F8F9FA]">
                        {idx + 1}. {qItem.questionTitle}
                      </span>
                      <span className="ml-2 text-[11px] text-[#9CA3AF]">
                        ({qItem.difficulty})
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-mono">
                    <span className="text-[#9CA3AF]">
                      Attempts: {qItem.totalSubmissionAttempts}
                    </span>
                    <span
                      className={
                        qItem.accepted ? 'text-[#35C98B]' : 'text-[#FFB703]'
                      }
                    >
                      {qItem.passedTestCases}/{qItem.totalTestCases} tests
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        qItem.accepted
                          ? 'bg-[#35C98B]/15 text-[#35C98B]'
                          : qItem.status === 'NOT ATTEMPTED' ||
                              qItem.status === 'NOT EXECUTED'
                            ? 'bg-[#090C10] text-[#9CA3AF]'
                            : 'bg-[#EF6464]/15 text-[#EF6464]'
                      }`}
                    >
                      {qItem.status}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#9CA3AF]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#9CA3AF]" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="p-5 border-t border-[#9CA3AF]/15 space-y-4 bg-[#0D1117]/50">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div>
                        <div className="text-[#9CA3AF]">Last Submitted (IST)</div>
                        <div className="text-[#F8F9FA] mt-0.5">
                          {formatIST(qItem.lastSubmittedAt)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#9CA3AF]">Accepted At (IST)</div>
                        <div className="text-[#35C98B] mt-0.5">
                          {formatIST(qItem.acceptedAt)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#9CA3AF]">Failed Test Case</div>
                        <div className="font-mono text-[#F8F9FA] mt-0.5">
                          {qItem.failedTestCaseNumber
                            ? `#${qItem.failedTestCaseNumber}`
                            : '—'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#9CA3AF]">Execution Error</div>
                        <div className="font-mono text-[#EF6464] mt-0.5 truncate">
                          {qItem.executionError || '—'}
                        </div>
                      </div>
                    </div>

                    {qItem.failedTestCaseNumber && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                        <div className="p-3 rounded-lg bg-[#090C10] border border-[#9CA3AF]/20">
                          <div className="text-[10px] font-sans uppercase text-[#9CA3AF] mb-1">
                            Expected Output
                          </div>
                          <div className="text-[#35C98B] break-all">
                            {qItem.expectedOutput || '—'}
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-[#090C10] border border-[#EF6464]/30">
                          <div className="text-[10px] font-sans uppercase text-[#9CA3AF] mb-1">
                            Actual Output
                          </div>
                          <div className="text-[#EF6464] break-all">
                            {qItem.actualOutput || '—'}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="rounded-lg border border-[#9CA3AF]/20 overflow-hidden">
                      <div className="px-3 py-1.5 bg-[#161B22] border-b border-[#9CA3AF]/15 text-[11px] font-mono text-[#9CA3AF]">
                        {qItem.accepted
                          ? 'Official Accepted Solution'
                          : 'Latest Saved Code'}
                      </div>
                      <div className="h-56 bg-[#090C10]">
                        <Editor
                          height="100%"
                          defaultLanguage="python"
                          value={qItem.finalCode || '# No code saved'}
                          theme="vs-dark"
                          options={{
                            readOnly: true,
                            minimap: { enabled: false },
                            scrollBeyondLastLine: false,
                            fontSize: 12.5,
                            fontFamily: "'JetBrains Mono', monospace",
                          }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Submission Attempt History */}
      <div className="bg-[#161B22] border border-[#9CA3AF]/20 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-[#9CA3AF]/15 flex items-center gap-2">
          <History className="w-4 h-4 text-[#FFB703]" />
          <h2 className="text-sm font-bold text-[#F8F9FA]">
            Submission Attempt History ({attempts.length})
          </h2>
        </div>

        {attempts.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#9CA3AF]">
            No submission attempts recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-[#9CA3AF]/15">
            {attempts.map((att) => {
              const isExpanded = expandedAttemptId === att.id;
              return (
                <div key={att.id} className="px-5 py-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          att.accepted
                            ? 'bg-[#35C98B]/15 text-[#35C98B]'
                            : 'bg-[#EF6464]/15 text-[#EF6464]'
                        }`}
                      >
                        {att.status}
                      </span>
                      <span className="font-semibold text-[#F8F9FA]">
                        {att.questionTitle}
                      </span>
                      <span className="font-mono text-[#9CA3AF]">
                        Attempt #{att.attemptNumber}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-[11px] font-mono text-[#9CA3AF]">
                      <span>
                        {att.passedTestCases}/{att.totalTestCases} passed
                      </span>
                      <span>
                        {formatIST(att.submittedAt || att.clientSubmittedAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedAttemptId(isExpanded ? null : att.id)
                        }
                        className="text-[#FFB703] hover:underline cursor-pointer"
                      >
                        {isExpanded ? 'Hide Code' : 'View Code'}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="h-44 rounded-lg overflow-hidden border border-[#9CA3AF]/20">
                      <Editor
                        height="100%"
                        defaultLanguage="python"
                        value={att.submittedCode || ''}
                        theme="vs-dark"
                        options={{
                          readOnly: true,
                          minimap: { enabled: false },
                          scrollBeyondLastLine: false,
                          fontSize: 12,
                          fontFamily: "'JetBrains Mono', monospace",
                        }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
