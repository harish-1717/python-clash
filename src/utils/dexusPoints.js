import { resolveTeamLot } from '../data/lotIdentities.js';

export const PYTHON_CLASH_EVENT_ID = 'python-clash';
export const PYTHON_CLASH_EVENT_NAME = 'Python Clash';

export const DEXUS_PRIZE_POINTS = Object.freeze({
  FIRST_PRIZE: 20,
  SECOND_PRIZE: 10,
});

/**
 * Builds the immutable, admin-only DEXUS overall competition points record
 * for an event's confirmed First and Second Prize winners.
 *
 * Points are strictly derived from prize position (20 for 1st, 10 for 2nd)
 * and cannot be overridden by callers or judges.
 */
export function buildDexusEventResultsPayload({
  eventId = PYTHON_CLASH_EVENT_ID,
  eventName = PYTHON_CLASH_EVENT_NAME,
  firstPlace,
  secondPlace,
  judgeUser,
  judgeName,
  clientAwardedAt,
}) {
  const firstId = firstPlace?.teamId;
  const secondId = secondPlace?.teamId;

  if (!firstId || !secondId) {
    throw new Error(
      'Both First Prize and Second Prize teams are required to assign DEXUS points.'
    );
  }
  if (firstId === secondId) {
    throw new Error(
      'First Prize and Second Prize must be assigned to two different teams.'
    );
  }

  const resolvedName =
    judgeName || judgeUser?.displayName || judgeUser?.email || 'Judge';
  const nowIso = clientAwardedAt || new Date().toISOString();

  const firstRecord = {
    teamId: firstId,
    teamName: firstPlace.teamName || firstId,
    lot: resolveTeamLot(firstPlace),
    college: firstPlace.college || '',
    prize: 'First Prize',
    position: 1,
    points: DEXUS_PRIZE_POINTS.FIRST_PRIZE,
  };

  const secondRecord = {
    teamId: secondId,
    teamName: secondPlace.teamName || secondId,
    lot: resolveTeamLot(secondPlace),
    college: secondPlace.college || '',
    prize: 'Second Prize',
    position: 2,
    points: DEXUS_PRIZE_POINTS.SECOND_PRIZE,
  };

  return {
    eventId,
    eventName,
    finalized: true,
    awardedByJudgeUid: judgeUser?.uid || null,
    awardedByJudgeName: resolvedName,
    awardedByJudgeEmail: judgeUser?.email || '',
    firstPlace: firstRecord,
    secondPlace: secondRecord,
    teamPoints: {
      [firstId]: DEXUS_PRIZE_POINTS.FIRST_PRIZE,
      [secondId]: DEXUS_PRIZE_POINTS.SECOND_PRIZE,
    },
    results: [firstRecord, secondRecord],
    clientAwardedAt: nowIso,
  };
}

/**
 * Resolves a team's Overall DEXUS Points and prize label for Admin views/exports.
 * Prefers the admin-only dexusEventResults document and falls back deterministically
 * to the immutable confirmed prize positions in finalWinners.
 */
export function resolveTeamDexusPoints({ eventResults, finalWinners, teamId }) {
  if (!teamId) return null;

  if (eventResults?.finalized) {
    if (eventResults.firstPlace?.teamId === teamId) {
      return {
        prize: 'First Prize',
        position: 1,
        points: DEXUS_PRIZE_POINTS.FIRST_PRIZE,
      };
    }
    if (eventResults.secondPlace?.teamId === teamId) {
      return {
        prize: 'Second Prize',
        position: 2,
        points: DEXUS_PRIZE_POINTS.SECOND_PRIZE,
      };
    }
    if (
      eventResults.teamPoints &&
      typeof eventResults.teamPoints[teamId] === 'number'
    ) {
      const pts = eventResults.teamPoints[teamId];
      return {
        prize:
          pts === DEXUS_PRIZE_POINTS.FIRST_PRIZE
            ? 'First Prize'
            : pts === DEXUS_PRIZE_POINTS.SECOND_PRIZE
              ? 'Second Prize'
              : 'Winner',
        position: pts === DEXUS_PRIZE_POINTS.FIRST_PRIZE ? 1 : 2,
        points: pts,
      };
    }
    return null;
  }

  if (finalWinners?.finalized) {
    if (finalWinners.firstPlace?.teamId === teamId) {
      return {
        prize: 'First Prize',
        position: 1,
        points: DEXUS_PRIZE_POINTS.FIRST_PRIZE,
      };
    }
    if (finalWinners.secondPlace?.teamId === teamId) {
      return {
        prize: 'Second Prize',
        position: 2,
        points: DEXUS_PRIZE_POINTS.SECOND_PRIZE,
      };
    }
  }

  return null;
}
