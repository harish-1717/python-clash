import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ClipboardEdit,
  LayoutDashboard,
  Loader2,
  LogOut,
  Trophy,
} from 'lucide-react';
import { subscribeToAuthState } from '../../firebase/authService';
import {
  resolvePortalRole,
  signInJudgeWithGoogle,
  signOutAdmin,
} from '../../firebase/adminService';
import {
  fetchAllJudgeEvaluationsByTeam,
  fetchFinalWinners,
  fetchJudgeConfig,
  fetchJudgeRoster,
  fetchTeamProgressForJudging,
  saveTeamEvaluation,
  submitTwoWinnersAtomic,
} from '../../firebase/judgeService';
import {
  calculateTeamEvaluationTotals,
  rankTeamsForJudging,
} from '../../utils/judgeScoring';
import BrandLogos from '../BrandLogos';
import JudgeLoginScreen from './JudgeLoginScreen';
import JudgeDashboard from './JudgeDashboard';
import JudgeTeamScoringSheet from './JudgeTeamScoringSheet';
import JudgeWinnerSelection from './JudgeWinnerSelection';
import JudgeWinnerConfirmation from './JudgeWinnerConfirmation';
import JudgeThankYouPage from './JudgeThankYouPage';

function normalizeJudgePath(pathname) {
  const clean = (pathname || '/judge').replace(/\/+$/, '') || '/judge';
  if (clean === '/judge/score') return '/judge/score';
  if (clean === '/judge/winners') return '/judge/winners';
  if (clean === '/judge/thank-you') return '/judge/thank-you';
  return '/judge';
}

export default function JudgeApp() {
  const [checking, setChecking] = useState(true);
  const [judgeSession, setJudgeSession] = useState(null);
  const [authError, setAuthError] = useState('');

  const [route, setRoute] = useState(() =>
    typeof window !== 'undefined'
      ? normalizeJudgePath(window.location.pathname)
      : '/judge'
  );

  const [teams, setTeams] = useState([]);
  const [progressByTeam, setProgressByTeam] = useState({});
  const progressByTeamRef = useRef(progressByTeam);
  progressByTeamRef.current = progressByTeam;
  const [teamProgressLoading, setTeamProgressLoading] = useState(false);
  const inFlightTeamLoadsRef = useRef({});
  const [evaluationsByTeam, setEvaluationsByTeam] = useState({});
  const [config, setConfig] = useState({
    maxScore: 100,
    allowIncompleteScoring: false,
    allowJudgeScoreEdit: true,
    configured: false,
  });
  const [finalWinners, setFinalWinners] = useState(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');

  const [selectedTeamId, setSelectedTeamId] = useState(() => {
    try {
      return window.sessionStorage.getItem('dexus:judge:selected-team') || null;
    } catch {
      return null;
    }
  });
  const [confirmingWinners, setConfirmingWinners] = useState(false);
  const [firstPlaceId, setFirstPlaceId] = useState('');
  const [secondPlaceId, setSecondPlaceId] = useState('');
  const [tieBreakerNote, setTieBreakerNote] = useState('');

  const navigate = useCallback((targetPath, { replace = false } = {}) => {
    const normalized = normalizeJudgePath(targetPath);
    setRoute(normalized);
    if (normalized !== '/judge/winners') {
      setConfirmingWinners(false);
    }
    if (
      typeof window !== 'undefined' &&
      window.location.pathname !== normalized
    ) {
      if (replace) {
        window.history.replaceState({}, '', normalized);
      } else {
        window.history.pushState({}, '', normalized);
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeJudgePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState(async (firebaseUser) => {
      if (!firebaseUser) {
        setJudgeSession(null);
        setChecking(false);
        return;
      }

      const access = await resolvePortalRole(firebaseUser.uid);
      if (!access.authorized || !access.allowJudgeAccess) {
        await signOutAdmin().catch(() => {});
        setJudgeSession(null);
        setAuthError(
          'Your Google account is not authorized to access the DEXUS judging portal. Please contact the event administrator.'
        );
      } else {
        setAuthError('');
        setJudgeSession({
          user: firebaseUser,
          role: access.role,
          roleName: access.name,
        });
      }
      setChecking(false);
    });

    return () => unsubscribe();
  }, []);

  const loadJudgeData = useCallback(async () => {
    if (!judgeSession?.user?.uid) return;
    setDataLoading(true);
    setDataError('');
    try {
      const [roster, cfg, evals, winners] = await Promise.all([
        fetchJudgeRoster(),
        fetchJudgeConfig(),
        fetchAllJudgeEvaluationsByTeam(),
        fetchFinalWinners(),
      ]);
      setTeams(roster);
      setConfig(cfg);
      setEvaluationsByTeam(evals);
      setFinalWinners(winners);
      setSelectedTeamId((prev) => {
        if (prev && roster.some((t) => t.teamId === prev)) return prev;
        return roster[0]?.teamId || null;
      });
    } catch (err) {
      setDataError(err?.message || 'Unable to load judge portal data.');
    } finally {
      setDataLoading(false);
    }
  }, [judgeSession?.user?.uid]);

  const ensureTeamProgressLoaded = useCallback(
    async (teamId) => {
      if (!teamId || !judgeSession?.user?.uid) return;
      if (
        progressByTeamRef.current[teamId] ||
        inFlightTeamLoadsRef.current[teamId]
      ) {
        return;
      }
      inFlightTeamLoadsRef.current[teamId] = true;
      setTeamProgressLoading(true);
      try {
        const data = await fetchTeamProgressForJudging(teamId, {
          isAdmin: judgeSession.role === 'admin',
        });
        setProgressByTeam((prev) => ({ ...prev, [teamId]: data }));
      } catch (err) {
        if (err?.code === 'permission-denied') {
          setDataError(
            'Permission denied reading team submissions/progress. Please publish the updated firestore.rules in Firebase Console.'
          );
        }
      } finally {
        delete inFlightTeamLoadsRef.current[teamId];
        setTeamProgressLoading(false);
      }
    },
    [judgeSession?.user?.uid, judgeSession?.role]
  );

  useEffect(() => {
    if (judgeSession?.user?.uid) {
      loadJudgeData();
    }
  }, [judgeSession?.user?.uid, loadJudgeData]);

  useEffect(() => {
    if (route === '/judge/score' && selectedTeamId && judgeSession?.user?.uid) {
      ensureTeamProgressLoaded(selectedTeamId);
    }
  }, [route, selectedTeamId, judgeSession?.user?.uid, ensureTeamProgressLoaded]);

  // Enforce finalized lock: visiting /judge or any subroute after finalization shows Thank You
  useEffect(() => {
    if (finalWinners?.finalized && route !== '/judge/thank-you') {
      navigate('/judge/thank-you', { replace: true });
    }
  }, [finalWinners?.finalized, route, navigate]);

  const rankedRows = useMemo(() => {
    const entries = teams.map((team) => {
      const progData = progressByTeam[team.teamId] || null;
      const evalDoc = evaluationsByTeam[team.teamId] || null;
      const verifiedTotals = progData
        ? calculateTeamEvaluationTotals(evalDoc, progData.progressByQ)
        : null;

      return {
        teamId: team.teamId,
        teamName: team.teamName,
        lot: team.lot,
        college: team.college || '',
        acceptedCount: progData
          ? progData.acceptedCount || 0
          : evalDoc?.perQuestion
            ? Object.values(evalDoc.perQuestion).filter((q) => q?.accepted)
                .length
            : 0,
        timeExpired: Boolean(progData?.timeExpired),
        allFiveCompleted:
          progData?.allFiveCompleted ?? Boolean(evalDoc?.allFiveCompleted),
        fifthCompletionAtMs:
          progData?.fifthCompletionAtMs ??
          evalDoc?.fifthCompletionAtMs ??
          null,
        verifiedTestCaseTotal:
          verifiedTotals?.testCaseTotal ?? evalDoc?.testCaseTotal ?? 0,
        scoringStatus: evalDoc?.scoringStatus || 'not_started',
        totalScore:
          evalDoc && typeof evalDoc.score === 'number' ? evalDoc.score : null,
        evaluation: evalDoc,
      };
    });

    return rankTeamsForJudging(entries);
  }, [teams, progressByTeam, evaluationsByTeam]);

  const selectedTeam = useMemo(
    () => teams.find((t) => t.teamId === selectedTeamId) || teams[0] || null,
    [teams, selectedTeamId]
  );

  const handleGoogleLogin = async () => {
    const session = await signInJudgeWithGoogle();
    setAuthError('');
    setJudgeSession({
      user: session.user,
      role: session.role,
      roleName: session.roleName,
    });
  };

  const handleLogout = async () => {
    await signOutAdmin();
    setJudgeSession(null);
    setTeams([]);
    setEvaluationsByTeam({});
    setProgressByTeam({});
    setFinalWinners(null);
    navigate('/judge', { replace: true });
  };

  const handleSelectTeam = (teamId) => {
    setSelectedTeamId(teamId);
    try {
      window.sessionStorage.setItem('dexus:judge:selected-team', teamId);
    } catch {
      // ignore
    }
    navigate('/judge/score');
  };

  const handleSaveEvaluation = async ({
    team,
    evaluation,
    questionProgressByQ,
    mode,
  }) => {
    const existing = evaluationsByTeam[team.teamId];
    if (
      mode === 'draft' &&
      existing?.scoringStatus === 'in_progress' &&
      JSON.stringify(existing.questionEvaluations) ===
        JSON.stringify(evaluation.questionEvaluations) &&
      JSON.stringify(existing.explanation) ===
        JSON.stringify(evaluation.explanation)
    ) {
      return;
    }

    const saved = await saveTeamEvaluation({
      judgeUser: judgeSession.user,
      judgeName:
        judgeSession.roleName ||
        judgeSession.user.displayName ||
        judgeSession.user.email,
      team,
      evaluation,
      questionProgressByQ,
      mode,
      isAdmin: judgeSession.role === 'admin',
      allowJudgeScoreEdit: config.allowJudgeScoreEdit,
    });

    setEvaluationsByTeam((prev) => ({
      ...prev,
      [team.teamId]: saved,
    }));
  };

  const handleConfirmWinners = async () => {
    const firstPlace = rankedRows.find((r) => r.teamId === firstPlaceId);
    const secondPlace = rankedRows.find((r) => r.teamId === secondPlaceId);
    const finalizedRows = rankedRows.filter(
      (r) => r.scoringStatus === 'completed'
    );
    const autoTop2 = finalizedRows.slice(0, 2).map((r) => ({
      teamId: r.teamId,
      teamName: r.teamName,
      score: r.totalScore,
    }));
    const overrodeAutoRank = Boolean(
      autoTop2.length >= 2 &&
        (firstPlace?.teamId !== autoTop2[0].teamId ||
          secondPlace?.teamId !== autoTop2[1].teamId)
    );

    const saved = await submitTwoWinnersAtomic({
      judgeUser: judgeSession.user,
      judgeName:
        judgeSession.roleName ||
        judgeSession.user.displayName ||
        judgeSession.user.email,
      firstPlace,
      secondPlace,
      automaticTop2: autoTop2,
      overrodeAutoRank,
      tieBreakerNote,
    });
    setFinalWinners(saved);
    navigate('/judge/thank-you', { replace: true });
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-bold text-slate-700">
          <Loader2 className="w-5 h-5 animate-spin text-orange-600" />
          <span>Verifying Judge Session...</span>
        </div>
      </div>
    );
  }

  if (!judgeSession) {
    return (
      <JudgeLoginScreen
        onGoogleLogin={handleGoogleLogin}
        externalError={authError}
      />
    );
  }

  const isFinalized = Boolean(finalWinners?.finalized);
  const judgeDisplayName =
    judgeSession.roleName ||
    judgeSession.user.displayName ||
    judgeSession.user.email ||
    'Judge';

  const firstPlaceObj =
    rankedRows.find((r) => r.teamId === firstPlaceId) || null;
  const secondPlaceObj =
    rankedRows.find((r) => r.teamId === secondPlaceId) || null;
  const finalizedRows = rankedRows.filter(
    (r) => r.scoringStatus === 'completed'
  );
  const overrodeAutoRank = Boolean(
    finalizedRows.length >= 2 &&
      firstPlaceObj &&
      secondPlaceObj &&
      (firstPlaceObj.teamId !== finalizedRows[0].teamId ||
        secondPlaceObj.teamId !== finalizedRows[1].teamId)
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col overflow-x-hidden">
      {/* Light Theme Judge Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-1.5 sm:py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <BrandLogos variant="light" size="sm" />
            <div className="hidden sm:block h-5 w-px bg-slate-200" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900 truncate leading-tight">
                Judge Panel
              </div>
              <div className="text-[10px] sm:text-[11px] text-slate-500 truncate leading-tight">
                {judgeDisplayName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                isFinalized
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-orange-50 text-orange-700 border-orange-200'
              }`}
            >
              {isFinalized ? 'Winners Confirmed' : 'Judging Open'}
            </span>

            {!isFinalized && (
              <nav className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                {[
                  { path: '/judge', label: 'Teams', icon: LayoutDashboard },
                  {
                    path: '/judge/score',
                    label: 'Score Sheet',
                    icon: ClipboardEdit,
                  },
                  {
                    path: '/judge/winners',
                    label: 'Ranking & Winners',
                    icon: Trophy,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = route === item.path;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => navigate(item.path)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-orange-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Logout"
              className="min-h-[40px] min-w-[40px] sm:min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:text-red-700 hover:border-red-300 hover:bg-red-50/50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Compact Mobile Navigation Tabs (< 768px) */}
        {!isFinalized && (
          <nav
            aria-label="Judge mobile navigation"
            className="md:hidden border-t border-slate-100 px-3 py-1.5 grid grid-cols-3 gap-1.5 bg-slate-50/90"
          >
            {[
              { path: '/judge', label: 'Teams', icon: LayoutDashboard },
              {
                path: '/judge/score',
                label: 'Evaluate',
                icon: ClipboardEdit,
              },
              {
                path: '/judge/winners',
                label: 'Winners',
                icon: Trophy,
              },
            ].map((item) => {
              const Icon = item.icon;
              const active = route === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-orange-600 text-white shadow-2xs'
                      : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-4 py-3 sm:py-6 pb-6 space-y-3 sm:space-y-4 min-w-0">
        {dataError && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs sm:text-sm text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{dataError}</span>
          </div>
        )}

        {dataLoading ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 text-slate-600 shadow-xs">
            <Loader2 className="w-6 h-6 animate-spin text-orange-600" />
            <span className="text-sm font-semibold">
              Loading teams, verified submissions, and scoring sheets...
            </span>
          </div>
        ) : isFinalized || route === '/judge/thank-you' ? (
          <JudgeThankYouPage finalWinners={finalWinners} />
        ) : route === '/judge/score' && selectedTeam ? (
          teamProgressLoading && !progressByTeam[selectedTeam.teamId] ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 text-slate-600 shadow-xs">
              <Loader2 className="w-6 h-6 animate-spin text-orange-600" />
              <span className="text-sm font-semibold">
                Loading {selectedTeam.teamName} submissions...
              </span>
            </div>
          ) : (
            <JudgeTeamScoringSheet
              team={selectedTeam}
              teams={teams}
              onSwitchTeam={handleSelectTeam}
              progressData={progressByTeam[selectedTeam.teamId]}
              existingEvaluation={evaluationsByTeam[selectedTeam.teamId]}
              judgeUser={judgeSession.user}
              isAdmin={judgeSession.role === 'admin'}
              allowJudgeScoreEdit={config.allowJudgeScoreEdit}
              isWinnersFinalized={isFinalized}
              onBack={() => navigate('/judge')}
              onSaveEvaluation={handleSaveEvaluation}
            />
          )
        ) : route === '/judge/winners' ? (
          confirmingWinners ? (
            <JudgeWinnerConfirmation
              firstPlace={firstPlaceObj}
              secondPlace={secondPlaceObj}
              overrodeAutoRank={overrodeAutoRank}
              tieBreakerNote={tieBreakerNote}
              onBack={() => setConfirmingWinners(false)}
              onConfirmSubmit={handleConfirmWinners}
            />
          ) : (
            <JudgeWinnerSelection
              rankedRows={rankedRows}
              firstPlaceId={firstPlaceId}
              secondPlaceId={secondPlaceId}
              tieBreakerNote={tieBreakerNote}
              onChangeFirstPlace={setFirstPlaceId}
              onChangeSecondPlace={setSecondPlaceId}
              onChangeTieBreakerNote={setTieBreakerNote}
              onBackToDashboard={() => navigate('/judge')}
              onProceedToConfirm={() => setConfirmingWinners(true)}
            />
          )
        ) : (
          <JudgeDashboard
            teamRows={rankedRows}
            onSelectTeam={handleSelectTeam}
            onGoToRanking={() => navigate('/judge/winners')}
          />
        )}
      </main>
    </div>
  );
}
