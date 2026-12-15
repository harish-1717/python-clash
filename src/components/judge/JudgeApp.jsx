import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  Loader2,
  LogOut,
  LayoutDashboard,
  ClipboardEdit,
  Trophy,
} from 'lucide-react';
import { subscribeToAuthState } from '../../firebase/authService';
import {
  resolvePortalRole,
  signInJudgeWithGoogle,
  signOutAdmin,
} from '../../firebase/adminService';
import {
  fetchFinalWinners,
  fetchJudgeConfig,
  fetchJudgeOwnScores,
  fetchJudgeRoster,
  saveJudgeScore,
  submitFinalWinnersAtomic,
} from '../../firebase/judgeService';
import BrandLogos from '../BrandLogos';
import JudgeLoginScreen from './JudgeLoginScreen';
import JudgeDashboard from './JudgeDashboard';
import JudgeScoreEntry from './JudgeScoreEntry';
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
  const [config, setConfig] = useState({
    maxScore: 100,
    allowIncompleteScoring: false,
    allowJudgeScoreEdit: true,
    configured: false,
  });
  const [scoresMap, setScoresMap] = useState({});
  const [finalWinners, setFinalWinners] = useState(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');

  const [confirmingWinners, setConfirmingWinners] = useState(false);
  const [selections, setSelections] = useState({
    firstPlace: null,
    secondPlace: null,
    thirdPlace: null,
  });

  const navigate = useCallback((targetPath, { replace = false } = {}) => {
    const normalized = normalizeJudgePath(targetPath);
    setRoute(normalized);
    if (normalized !== '/judge/winners') {
      setConfirmingWinners(false);
    }
    if (typeof window !== 'undefined' && window.location.pathname !== normalized) {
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

  const loadJudgeData = useCallback(async (uid) => {
    if (!uid) return;
    setDataLoading(true);
    setDataError('');
    try {
      const [roster, cfg, scores, winners] = await Promise.all([
        fetchJudgeRoster(),
        fetchJudgeConfig(),
        fetchJudgeOwnScores(uid),
        fetchFinalWinners(),
      ]);
      setTeams(roster);
      setConfig(cfg);
      setScoresMap(scores);
      setFinalWinners(winners);
    } catch (err) {
      setDataError(err?.message || 'Unable to load judging data.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (judgeSession?.user?.uid) {
      loadJudgeData(judgeSession.user.uid);
    }
  }, [judgeSession?.user?.uid, loadJudgeData]);

  const scoredCount = useMemo(
    () => teams.filter((t) => Boolean(scoresMap[t.teamId])).length,
    [teams, scoresMap]
  );
  const allRequiredScored =
    teams.length > 0 &&
    (scoredCount === teams.length || Boolean(config?.allowIncompleteScoring));

  // Route guards once data is loaded
  useEffect(() => {
    if (!judgeSession || dataLoading) return;
    if (finalWinners?.finalized) {
      if (route === '/judge/score' || route === '/judge/winners') {
        navigate('/judge/thank-you', { replace: true });
      }
      return;
    }
    if (route === '/judge/thank-you' && !finalWinners?.finalized) {
      navigate('/judge', { replace: true });
      return;
    }
    if (route === '/judge/winners' && !allRequiredScored) {
      navigate('/judge/score', { replace: true });
    }
  }, [
    judgeSession,
    dataLoading,
    finalWinners,
    route,
    allRequiredScored,
    navigate,
  ]);

  const handleGoogleLogin = async () => {
    setAuthError('');
    const result = await signInJudgeWithGoogle();
    setJudgeSession(result);
  };

  const handleLogout = async () => {
    await signOutAdmin();
    setJudgeSession(null);
    setTeams([]);
    setScoresMap({});
    setFinalWinners(null);
    setSelections({ firstPlace: null, secondPlace: null, thirdPlace: null });
    navigate('/judge', { replace: true });
  };

  const handleSaveScore = async ({ teamId, teamName, score }) => {
    await saveJudgeScore({
      judgeUser: judgeSession.user,
      judgeName:
        judgeSession.roleName ||
        judgeSession.user.displayName ||
        judgeSession.user.email,
      teamId,
      teamName,
      score,
      maxScore: config.maxScore,
      allowJudgeScoreEdit: config.allowJudgeScoreEdit,
      isAdmin: judgeSession.role === 'admin',
    });
    const freshScores = await fetchJudgeOwnScores(judgeSession.user.uid);
    setScoresMap(freshScores);
  };

  const handleChangeSelection = (slotKey, teamObj) => {
    setSelections((prev) => ({
      ...prev,
      [slotKey]: teamObj,
    }));
  };

  const handleConfirmWinners = async () => {
    const saved = await submitFinalWinnersAtomic({
      judgeUser: judgeSession.user,
      judgeName:
        judgeSession.roleName ||
        judgeSession.user.displayName ||
        judgeSession.user.email,
      firstPlace: selections.firstPlace,
      secondPlace: selections.secondPlace,
      thirdPlace: selections.thirdPlace,
    });
    setFinalWinners(saved);
    setConfirmingWinners(false);
    navigate('/judge/thank-you', { replace: true });
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#FFFDF9] to-[#FFF5E8] flex flex-col items-center justify-center gap-3 text-stone-700">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-md">
          <Award className="w-5 h-5" />
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
          <span>Verifying judge authorization...</span>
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

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#FFFDF9] via-[#FFF8F0] to-[#FFEFDF]/50 text-stone-900 flex flex-col overflow-x-hidden">
      {/* Dedicated Light-Theme Judge Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-orange-200/75 px-4 sm:px-6 py-2.5">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/judge')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <BrandLogos variant="light" size="sm" />
          </button>

          {/* Compact Route Navigation */}
          <nav className="hidden sm:flex items-center gap-1.5 bg-orange-50/80 border border-orange-200/70 rounded-2xl p-1">
            <button
              type="button"
              onClick={() => navigate('/judge')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                route === '/judge'
                  ? 'bg-white text-orange-700 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Overview
            </button>

            {!isFinalized && (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/judge/score')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    route === '/judge/score'
                      ? 'bg-white text-orange-700 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <ClipboardEdit className="w-3.5 h-3.5" />
                  Score Teams
                </button>

                <button
                  type="button"
                  disabled={!allRequiredScored}
                  onClick={() => navigate('/judge/winners')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    route === '/judge/winners'
                      ? 'bg-white text-orange-700 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5" />
                  Winners
                </button>
              </>
            )}

            {isFinalized && (
              <button
                type="button"
                onClick={() => navigate('/judge/thank-you')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  route === '/judge/thank-you'
                    ? 'bg-white text-orange-700 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                Thank You
              </button>
            )}
          </nav>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-orange-50 hover:bg-orange-100 border border-orange-200 text-stone-800 cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5 text-orange-600" />
            Sign Out
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-5 sm:py-8 space-y-4">
        {dataError && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-3.5 text-xs sm:text-sm text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{dataError}</span>
          </div>
        )}

        {dataLoading ? (
          <div className="rounded-3xl bg-white border border-orange-200/80 p-10 flex flex-col items-center justify-center gap-3 text-stone-600 shadow-sm">
            <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
            <span className="text-sm font-bold">
              Loading Judging Workspace...
            </span>
          </div>
        ) : route === '/judge/thank-you' && isFinalized ? (
          <JudgeThankYouPage finalWinners={finalWinners} />
        ) : route === '/judge/score' && !isFinalized ? (
          <JudgeScoreEntry
            teams={teams}
            scoresMap={scoresMap}
            config={config}
            isAdmin={judgeSession.role === 'admin'}
            onSaveScore={handleSaveScore}
            onContinueToWinners={() => navigate('/judge/winners')}
          />
        ) : route === '/judge/winners' && !isFinalized ? (
          confirmingWinners ? (
            <JudgeWinnerConfirmation
              selections={selections}
              onBack={() => setConfirmingWinners(false)}
              onConfirmSubmit={handleConfirmWinners}
            />
          ) : (
            <JudgeWinnerSelection
              teams={teams}
              scoresMap={scoresMap}
              selections={selections}
              onChangeSelection={handleChangeSelection}
              onBackToScoring={() => navigate('/judge/score')}
              onProceedToConfirm={() => setConfirmingWinners(true)}
            />
          )
        ) : (
          <JudgeDashboard
            teams={teams}
            scoresMap={scoresMap}
            config={config}
            finalWinners={finalWinners}
            onStartScoring={() => navigate('/judge/score')}
            onViewThankYou={() => navigate('/judge/thank-you')}
          />
        )}
      </main>
    </div>
  );
}
