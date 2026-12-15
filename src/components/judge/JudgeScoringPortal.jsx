import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, LogOut, AlertCircle, Loader2 } from 'lucide-react';
import {
  fetchFinalWinners,
  fetchJudgeConfig,
  fetchJudgeOwnScores,
  fetchJudgeRoster,
  saveJudgeScore,
  submitFinalWinnersAtomic,
} from '../../firebase/judgeService';
import JudgeScoreEntry from './JudgeScoreEntry';
import JudgeWinnerSelection from './JudgeWinnerSelection';
import JudgeWinnerConfirmation from './JudgeWinnerConfirmation';
import JudgeThankYouPage from './JudgeThankYouPage';

export default function JudgeScoringPortal({
  user,
  judgeName,
  adminTeams = null,
  isAdmin = false,
  embedded = false,
  onLogout,
}) {
  const [rosterTeams, setRosterTeams] = useState([]);
  const [config, setConfig] = useState({
    maxScore: 100,
    allowIncompleteScoring: false,
    allowJudgeScoreEdit: true,
    configured: false,
  });
  const [scoresMap, setScoresMap] = useState({});
  const [finalWinners, setFinalWinners] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Step flow: 'scoring' | 'winners' | 'confirm'
  const [step, setStep] = useState('scoring');
  const [selections, setSelections] = useState({
    firstPlace: null,
    secondPlace: null,
    thirdPlace: null,
  });

  const loadPortalState = useCallback(async () => {
    setError('');
    try {
      const [roster, cfg, scores, winners] = await Promise.all([
        fetchJudgeRoster(),
        fetchJudgeConfig(),
        fetchJudgeOwnScores(user?.uid),
        fetchFinalWinners(),
      ]);
      setRosterTeams(roster);
      setConfig(cfg);
      setScoresMap(scores);
      setFinalWinners(winners);
    } catch (err) {
      setError(err?.message || 'Unable to load judge scoring data.');
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    setLoading(true);
    loadPortalState();
  }, [loadPortalState]);

  // Strip all participant PII: judge scoring only ever receives { teamId, teamName }
  const teams = useMemo(() => {
    if (Array.isArray(adminTeams) && adminTeams.length > 0) {
      return adminTeams
        .map((t) => ({
          teamId: t.teamId || t.id,
          teamName: t.teamName || t.teamId || t.id,
        }))
        .sort((a, b) => a.teamName.localeCompare(b.teamName));
    }
    return rosterTeams;
  }, [adminTeams, rosterTeams]);

  const handleSaveScore = async ({ teamId, teamName, score }) => {
    await saveJudgeScore({
      judgeUser: user,
      judgeName: judgeName || user?.displayName || user?.email,
      teamId,
      teamName,
      score,
      maxScore: config.maxScore,
      allowJudgeScoreEdit: config.allowJudgeScoreEdit,
      isAdmin,
    });
    const freshScores = await fetchJudgeOwnScores(user?.uid);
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
      judgeUser: user,
      judgeName: judgeName || user?.displayName || user?.email,
      firstPlace: selections.firstPlace,
      secondPlace: selections.secondPlace,
      thirdPlace: selections.thirdPlace,
    });
    setFinalWinners(saved);
  };

  const resolvedJudgeName =
    judgeName || user?.displayName || user?.email || 'Admin';

  const content = (
    <div className="max-w-3xl w-full mx-auto px-4 py-5 sm:py-7 space-y-4">
      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-3.5 text-xs sm:text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl bg-white border border-orange-200/80 p-10 flex flex-col items-center justify-center gap-3 text-zinc-600 shadow-sm">
          <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
          <span className="text-sm font-semibold">
            Loading Judge Scoring Portal...
          </span>
        </div>
      ) : finalWinners?.finalized ? (
        <JudgeThankYouPage
          finalWinners={finalWinners}
          judgeName={resolvedJudgeName}
        />
      ) : step === 'scoring' ? (
        <JudgeScoreEntry
          teams={teams}
          scoresMap={scoresMap}
          config={config}
          isAdmin={isAdmin}
          onSaveScore={handleSaveScore}
          onContinueToWinners={() => setStep('winners')}
        />
      ) : step === 'winners' ? (
        <JudgeWinnerSelection
          teams={teams}
          scoresMap={scoresMap}
          selections={selections}
          onChangeSelection={handleChangeSelection}
          onBackToScoring={() => setStep('scoring')}
          onProceedToConfirm={() => setStep('confirm')}
        />
      ) : (
        <JudgeWinnerConfirmation
          selections={selections}
          onBack={() => setStep('winners')}
          onConfirmSubmit={handleConfirmWinners}
        />
      )}
    </div>
  );

  if (embedded) {
    return (
      <div className="rounded-3xl bg-gradient-to-b from-[#FFF9F2] to-[#FFFDF9] border border-orange-200/60 overflow-hidden">
        {content}
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#FFF9F2] via-[#FFFDF9] to-orange-50/40 text-zinc-900 flex flex-col overflow-x-hidden">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-orange-200/70 px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Award className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black tracking-tight text-zinc-900 truncate">
              DEXUS · JUDGE PORTAL
            </div>
            <div className="text-[10px] font-semibold text-orange-600 truncate">
              Python Clash · {resolvedJudgeName}
            </div>
          </div>
        </div>

        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-900 cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        )}
      </header>

      <main className="flex-1 w-full">{content}</main>
    </div>
  );
}
