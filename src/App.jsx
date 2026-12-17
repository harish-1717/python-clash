import React, { Suspense, lazy, useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import {
  subscribeToAuthState,
  fetchAuthorizedTeamForUser,
  loginTeam,
  logoutTeam,
} from './firebase/authService';
import {
  fetchExistingCompetitionState,
  finalizeCompetitionAtomic,
} from './firebase/sessionService';
import {
  loadAllQuestionProgress,
  QUESTION_STATUS,
} from './firebase/progressService';
import { QUESTIONS } from './data/questions';
import BrandLogos from './components/BrandLogos';
import LoginScreen from './components/LoginScreen';

const WelcomePage = lazy(() => import('./components/WelcomePage'));
const EnvironmentLoaderPage = lazy(
  () => import('./components/EnvironmentLoaderPage')
);
const Workspace = lazy(() => import('./components/Workspace'));
const ThankYouPage = lazy(() => import('./components/ThankYouPage'));
const AdminPortal = lazy(() => import('./components/admin/AdminPortal'));
const JudgeApp = lazy(() => import('./components/judge/JudgeApp'));

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#0D1117] text-[#F8F9FA] flex flex-col items-center justify-center p-6 text-center gap-4">
          <BrandLogos size="md" />
          <h2 className="text-lg font-bold">Something went wrong</h2>
          <p className="text-xs text-zinc-400 max-w-md">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-[#FFB703] text-[#0D1117] text-xs font-semibold cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const pathname =
    typeof window !== 'undefined' ? window.location.pathname : '/';
  const isAdminRoute = pathname.startsWith('/admin');
  const isJudgeRoute = pathname.startsWith('/judge');

  return (
    <AppErrorBoundary>
      <Suspense
        fallback={
          <div className="min-h-screen w-full bg-[#050608] text-[#F8F9FA] flex items-center justify-center">
            <div className="flex items-center gap-2.5 text-xs font-semibold text-zinc-400">
              <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
              <span>Loading Python Clash...</span>
            </div>
          </div>
        }
      >
        {isAdminRoute ? (
          <AdminPortal />
        ) : isJudgeRoute ? (
          <JudgeApp />
        ) : (
          <ParticipantApp />
        )}
      </Suspense>
    </AppErrorBoundary>
  );
}

function ParticipantApp() {
  const [authChecking, setAuthChecking] = useState(true);
  const [authSession, setAuthSession] = useState(null);
  const [phase, setPhase] = useState('welcome'); // 'welcome' | 'loading' | 'coding' | 'thankyou'
  const [workspaceInitData, setWorkspaceInitData] = useState(null);
  const [finalState, setFinalState] = useState(null);

  const resolveTeamPhase = useCallback(async (firebaseUser, team) => {
    try {
      const { session, finalReport } = await fetchExistingCompetitionState(
        team.teamId
      );

      if (finalReport || (session && session.status !== 'active')) {
        setFinalState({ finalReport, session });
        setPhase('thankyou');
        return;
      }

      if (session && session.status === 'active') {
        if (Date.now() >= session.deadlineAtMs) {
          const savedMap = await loadAllQuestionProgress({
            teamId: team.teamId,
            uid: firebaseUser.uid,
            questions: QUESTIONS,
          });
          for (const q of QUESTIONS) {
            const item = savedMap[q.questionId];
            if (item && !item.accepted && !item.lastSubmittedAtMs) {
              savedMap[q.questionId] = {
                ...item,
                status: QUESTION_STATUS.NOT_EXECUTED,
              };
            }
          }
          const txRes = await finalizeCompetitionAtomic({
            team,
            uid: firebaseUser.uid,
            session,
            reason: 'time_expired',
            questionProgressMap: savedMap,
            questions: QUESTIONS,
          }).catch(() => null);

          setFinalState({
            finalReport: txRes?.finalReport || null,
            session: { ...session, status: 'time_expired' },
          });
          setPhase('thankyou');
          return;
        }

        setPhase('loading');
        return;
      }

      setPhase('welcome');
    } catch {
      setPhase('welcome');
    }
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState(async (firebaseUser) => {
      if (!firebaseUser) {
        setAuthSession(null);
        setWorkspaceInitData(null);
        setFinalState(null);
        setAuthChecking(false);
        return;
      }

      try {
        const team = await fetchAuthorizedTeamForUser(firebaseUser.uid);
        setAuthSession({ user: firebaseUser, team });
        await resolveTeamPhase(firebaseUser, team);
      } catch {
        await logoutTeam().catch(() => {});
        setAuthSession(null);
      } finally {
        setAuthChecking(false);
      }
    });

    return () => unsubscribe();
  }, [resolveTeamPhase]);

  const handleLogin = async (email, password) => {
    const { user, team } = await loginTeam(email, password);
    setAuthSession({ user, team });
    await resolveTeamPhase(user, team);
  };

  const handleLogout = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen?.().catch(() => {});
    }
    await logoutTeam();
    setAuthSession(null);
    setWorkspaceInitData(null);
    setFinalState(null);
    setPhase('welcome');
  };

  const handleEnvironmentReady = useCallback(
    async ({ progressMap, session }) => {
      if (session.status !== 'active') {
        const existing = await fetchExistingCompetitionState(
          authSession.team.teamId
        ).catch(() => ({ finalReport: null }));
        setFinalState({ finalReport: existing.finalReport, session });
        setPhase('thankyou');
        return;
      }
      setWorkspaceInitData({ progressMap, session });
      setPhase('coding');
    },
    [authSession]
  );

  const handleFinalized = useCallback((finalReport, updatedSession) => {
    setFinalState({ finalReport, session: updatedSession });
    setPhase('thankyou');
  }, []);

  if (authChecking) {
    return (
      <div className="min-h-screen w-full bg-[#0D1117] bg-dev-grid flex flex-col items-center justify-center gap-4 text-zinc-400">
        <BrandLogos size="md" />
        <div className="flex items-center gap-2 text-xs font-medium">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FFB703]" />
          <span>Restoring team session...</span>
        </div>
      </div>
    );
  }

  if (!authSession) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  if (phase === 'welcome') {
    return (
      <WelcomePage
        team={authSession.team}
        onStart={() => setPhase('loading')}
        onLogout={handleLogout}
      />
    );
  }

  if (phase === 'loading') {
    return (
      <EnvironmentLoaderPage
        team={authSession.team}
        uid={authSession.user.uid}
        onReady={handleEnvironmentReady}
      />
    );
  }

  if (phase === 'thankyou') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
      >
        <ThankYouPage
          team={authSession.team}
          initialFinalReport={finalState?.finalReport}
          session={finalState?.session}
          onLogout={handleLogout}
        />
      </motion.div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden">
      <Workspace
        user={authSession.user}
        team={authSession.team}
        initialProgressMap={workspaceInitData?.progressMap}
        initialSession={workspaceInitData?.session}
        onFinalized={handleFinalized}
        onLogout={handleLogout}
      />
    </div>
  );
}
