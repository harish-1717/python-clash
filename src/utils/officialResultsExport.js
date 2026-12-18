import { DEXUS_PRIZE_POINTS, PYTHON_CLASH_EVENT_ID } from './dexusPoints.js';
import { toMillisSafe } from './timeUtils.js';

export const OFFICIAL_RESULTS_SCHEMA_VERSION = 1;
export const OFFICIAL_RESULTS_FILENAME = 'python-clash-official-results.json';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Generates a consistent normalized team key via trimming and lowercase normalization.
 */
export function normalizeTeamKey(teamName) {
  return String(teamName ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function toIsoTimestampOrNull(value) {
  if (!value && value !== 0) return null;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
  }
  const ms = toMillisSafe(value);
  return ms !== null && Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

function resolveParticipantEmail(participant, team, participantCount) {
  const candidates = [
    participant?.email,
    participant?.memberEmail,
    participant?.registeredEmail,
    participant?.userEmail,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      const trimmed = candidate.trim();
      return {
        rawEmail: trimmed,
        normalizedEmail: trimmed.toLowerCase(),
        source: 'participant_record',
      };
    }
  }

  // In Python Clash's solo-participant registration schema, the team's registered
  // email (also stored as the Firebase Auth account email) belongs to that sole participant.
  // Never substitute team.email across multiple members.
  if (
    participantCount === 1 &&
    typeof team?.email === 'string' &&
    team.email.trim()
  ) {
    const trimmed = team.email.trim();
    return {
      rawEmail: trimmed,
      normalizedEmail: trimmed.toLowerCase(),
      source: 'sole_participant_registration',
    };
  }

  return {
    rawEmail: null,
    normalizedEmail: null,
    source:
      participantCount > 1
        ? 'missing_individual_email_in_multi_member_team'
        : 'missing_registration_email',
  };
}

function mapMemberRecord(participant, team, participantCount) {
  if (!participant || typeof participant !== 'object') {
    return {
      member: {
        name: null,
        email: null,
        programme: null,
        role: null,
      },
      emailMeta: {
        rawEmail: null,
        normalizedEmail: null,
        source: 'invalid_participant_record',
      },
    };
  }

  const emailMeta = resolveParticipantEmail(
    participant,
    team,
    participantCount
  );

  return {
    member: {
      name:
        typeof participant.name === 'string' && participant.name.trim()
          ? participant.name.trim()
          : null,
      email: emailMeta.normalizedEmail || null,
      programme:
        typeof participant.individualProgramme === 'string' &&
        participant.individualProgramme.trim()
          ? participant.individualProgramme.trim()
          : typeof participant.programme === 'string' &&
              participant.programme.trim()
            ? participant.programme.trim()
            : null,
      role:
        typeof participant.role === 'string' && participant.role.trim()
          ? participant.role.trim()
          : null,
    },
    emailMeta,
  };
}

function extractQuestionScores(evalDoc) {
  const perQ = evalDoc?.perQuestion;
  const readQ = (qId) => {
    const val = perQ?.[qId]?.questionTotal;
    return typeof val === 'number' && Number.isFinite(val) ? val : null;
  };
  return {
    question1: readQ('q1'),
    question2: readQ('q2'),
    question3: readQ('q3'),
    question4: readQ('q4'),
    question5: readQ('q5'),
  };
}

/**
 * Builds and validates the standardized Python Clash official results JSON export
 * for ingestion by the central DEXUS Registration admin panel.
 *
 * Uses already-loaded admin state (no Firestore writes, no extra reads).
 */
export function buildOfficialResultsExport({
  teams = [],
  rankedRows = [],
  evaluationsByTeam = {},
  finalWinners = null,
  dexusEventResults = null,
  maxScore = 100,
  exportedAt = new Date().toISOString(),
}) {
  const errors = [];
  const warnings = [];
  const maximumJudgeScore =
    typeof maxScore === 'number' && maxScore > 0 ? maxScore : 100;

  if (!Array.isArray(teams) || teams.length === 0) {
    errors.push('No participating teams found to export.');
  }

  const rankedByTeamId = new Map();
  for (const row of rankedRows) {
    if (row?.teamId) rankedByTeamId.set(row.teamId, row);
  }

  const isConfirmed = Boolean(finalWinners?.finalized === true);
  const resultStatus = isConfirmed ? 'confirmed' : 'pending';

  const confirmedAtIso = isConfirmed
    ? toIsoTimestampOrNull(
        finalWinners.clientSubmittedAt ||
          dexusEventResults?.clientAwardedAt ||
          finalWinners.submittedAt ||
          dexusEventResults?.awardedAt
      )
    : null;

  const firstWinnerId = isConfirmed ? finalWinners?.firstPlace?.teamId : null;
  const secondWinnerId = isConfirmed ? finalWinners?.secondPlace?.teamId : null;

  if (isConfirmed) {
    if (!firstWinnerId || !secondWinnerId) {
      errors.push(
        'Official winner record is missing First Prize or Second Prize team.'
      );
    } else if (firstWinnerId === secondWinnerId) {
      errors.push(
        'Official winner record assigns First Prize and Second Prize to the same team.'
      );
    }

    if (dexusEventResults?.finalized) {
      if (
        dexusEventResults.firstPlace?.teamId !== firstWinnerId ||
        dexusEventResults.firstPlace?.points !== DEXUS_PRIZE_POINTS.FIRST_PRIZE
      ) {
        errors.push(
          'DEXUS competition points mismatch for First Prize winner.'
        );
      }
      if (
        dexusEventResults.secondPlace?.teamId !== secondWinnerId ||
        dexusEventResults.secondPlace?.points !==
          DEXUS_PRIZE_POINTS.SECOND_PRIZE
      ) {
        errors.push(
          'DEXUS competition points mismatch for Second Prize winner.'
        );
      }
    }
  } else {
    warnings.push(
      'Official winners have not been confirmed by judges yet. Export will have resultStatus "pending" with 0 overall points.'
    );
  }

  const seenTeamIds = new Set();
  const seenTeamKeys = new Set();
  const seenMemberEmails = new Map();
  const exportedTeams = [];

  for (const team of teams) {
    const teamId = team?.teamId || team?.id;
    const rawTeamName = typeof team?.teamName === 'string' ? team.teamName : '';
    const teamKey = normalizeTeamKey(rawTeamName);

    if (!teamId || !rawTeamName.trim()) {
      errors.push(
        `Team record "${teamId || 'unknown'}" is missing a valid registered teamName.`
      );
      continue;
    }

    if (seenTeamIds.has(teamId)) {
      errors.push(`Duplicate team record detected for "${rawTeamName}".`);
      continue;
    }
    seenTeamIds.add(teamId);

    if (seenTeamKeys.has(teamKey)) {
      errors.push(
        `Duplicate normalized teamKey "${teamKey}" detected for "${rawTeamName}".`
      );
      continue;
    }
    seenTeamKeys.add(teamKey);

    const evalDoc = evaluationsByTeam[teamId] || null;
    const rankedRow = rankedByTeamId.get(teamId) || null;

    const judgeScore =
      typeof evalDoc?.score === 'number' && Number.isFinite(evalDoc.score)
        ? evalDoc.score
        : null;

    if (
      judgeScore !== null &&
      (judgeScore < 0 || judgeScore > maximumJudgeScore)
    ) {
      errors.push(
        `Team "${rawTeamName}" has out-of-range judgeScore (${judgeScore}).`
      );
    }

    const testCaseMarks =
      typeof evalDoc?.testCaseTotal === 'number' ? evalDoc.testCaseTotal : null;
    const timeComplexityMarks =
      typeof evalDoc?.timeComplexityTotal === 'number'
        ? evalDoc.timeComplexityTotal
        : null;
    const spaceComplexityMarks =
      typeof evalDoc?.spaceComplexityTotal === 'number'
        ? evalDoc.spaceComplexityTotal
        : null;
    const explanationMarks =
      typeof evalDoc?.explanationTotal === 'number'
        ? evalDoc.explanationTotal
        : null;

    if (testCaseMarks !== null && (testCaseMarks < 0 || testCaseMarks > 50)) {
      errors.push(
        `Team "${rawTeamName}" has out-of-range testCaseMarks (${testCaseMarks}).`
      );
    }
    if (
      timeComplexityMarks !== null &&
      (timeComplexityMarks < 0 || timeComplexityMarks > 20)
    ) {
      errors.push(
        `Team "${rawTeamName}" has out-of-range timeComplexityMarks (${timeComplexityMarks}).`
      );
    }
    if (
      spaceComplexityMarks !== null &&
      (spaceComplexityMarks < 0 || spaceComplexityMarks > 10)
    ) {
      errors.push(
        `Team "${rawTeamName}" has out-of-range spaceComplexityMarks (${spaceComplexityMarks}).`
      );
    }
    if (
      explanationMarks !== null &&
      (explanationMarks < 0 || explanationMarks > 20)
    ) {
      errors.push(
        `Team "${rawTeamName}" has out-of-range explanationMarks (${explanationMarks}).`
      );
    }

    const scoringStatus = evalDoc?.scoringStatus || 'not_started';
    if (isConfirmed && (scoringStatus !== 'completed' || judgeScore === null)) {
      errors.push(
        `Team "${rawTeamName}" does not have a finalized judge evaluation (status: ${scoringStatus}).`
      );
    }

    let prizePosition = null;
    let overallPoints = 0;
    let winnerConfirmed = false;
    let teamConfirmedAt = null;

    if (isConfirmed) {
      if (teamId === firstWinnerId) {
        prizePosition = 'first';
        overallPoints = DEXUS_PRIZE_POINTS.FIRST_PRIZE;
        winnerConfirmed = true;
        teamConfirmedAt = confirmedAtIso;
      } else if (teamId === secondWinnerId) {
        prizePosition = 'second';
        overallPoints = DEXUS_PRIZE_POINTS.SECOND_PRIZE;
        winnerConfirmed = true;
        teamConfirmedAt = confirmedAtIso;
      }
    }

    const rawParticipants = Array.isArray(team?.participants)
      ? team.participants
      : [];
    const participantCount = rawParticipants.length;

    if (participantCount === 0) {
      errors.push(
        `Team "${rawTeamName}" has no registered members in participants[].`
      );
    }

    const members = rawParticipants.map((participant, memberIdx) => {
      const { member, emailMeta } = mapMemberRecord(
        participant,
        team,
        participantCount
      );
      const memberLabel =
        member.name ||
        participant?.participantId ||
        `Member #${memberIdx + 1}`;

      if (
        participant?.teamId &&
        String(participant.teamId).trim() !== String(teamId).trim()
      ) {
        errors.push(
          `Team "${rawTeamName}" member "${memberLabel}" belongs to mismatched teamId "${participant.teamId}".`
        );
      }

      if (!emailMeta.normalizedEmail) {
        const reason =
          emailMeta.source === 'missing_individual_email_in_multi_member_team'
            ? 'no individual email on participant record (cannot substitute team email for multi-member team)'
            : 'no email found on participant record or team registration';
        errors.push(
          `Team "${rawTeamName}" member "${memberLabel}" is missing a registered email (${reason}).`
        );
      } else if (!EMAIL_REGEX.test(emailMeta.normalizedEmail)) {
        errors.push(
          `Team "${rawTeamName}" member "${memberLabel}" has an invalid email "${emailMeta.rawEmail}".`
        );
      } else {
        const existingOwner = seenMemberEmails.get(emailMeta.normalizedEmail);
        if (existingOwner) {
          errors.push(
            `Duplicate member email "${emailMeta.normalizedEmail}" for team "${rawTeamName}" member "${memberLabel}" (already assigned to team "${existingOwner.teamName}" member "${existingOwner.memberLabel}").`
          );
        } else {
          seenMemberEmails.set(emailMeta.normalizedEmail, {
            teamName: rawTeamName,
            memberLabel,
          });
        }
      }

      return member;
    });

    const completionMs =
      rankedRow?.fifthCompletionAtMs ?? evalDoc?.fifthCompletionAtMs ?? null;

    const questionScores = extractQuestionScores(evalDoc);
    const detailsAvailable = Boolean(
      evalDoc?.perQuestion &&
        testCaseMarks !== null &&
        timeComplexityMarks !== null &&
        spaceComplexityMarks !== null &&
        explanationMarks !== null
    );

    exportedTeams.push({
      teamName: rawTeamName,
      teamKey,
      registration: {
        collegeName:
          typeof team?.college === 'string' && team.college.trim()
            ? team.college.trim()
            : null,
        department:
          typeof team?.programme === 'string' && team.programme.trim()
            ? team.programme.trim()
            : null,
        registrationStatus:
          team?.accountStatus === 'active'
            ? 'registered'
            : team?.accountStatus || 'registered',
      },
      members,
      judging: {
        judgeScore,
        maximumJudgeScore,
        rank: rankedRow?.rank ?? null,
        scoringStatus,
        detailsAvailable,
        questionScores,
        testCaseMarks,
        timeComplexityMarks,
        spaceComplexityMarks,
        explanationMarks,
        completionTimestamp: toIsoTimestampOrNull(completionMs),
      },
      award: {
        prizePosition,
        overallPoints,
        winnerConfirmed,
        confirmedAt: teamConfirmedAt,
      },
    });
  }

  if (isConfirmed) {
    if (firstWinnerId && !seenTeamIds.has(firstWinnerId)) {
      errors.push(
        `Confirmed First Prize winner (${firstWinnerId}) was not found in registered teams.`
      );
    }
    if (secondWinnerId && !seenTeamIds.has(secondWinnerId)) {
      errors.push(
        `Confirmed Second Prize winner (${secondWinnerId}) was not found in registered teams.`
      );
    }
  }

  // Sort exported teams by rank (ascending, unranked last), then teamName
  exportedTeams.sort((a, b) => {
    const rA = a.judging.rank ?? Number.MAX_SAFE_INTEGER;
    const rB = b.judging.rank ?? Number.MAX_SAFE_INTEGER;
    if (rA !== rB) return rA - rB;
    return a.teamName.localeCompare(b.teamName);
  });

  const firstPrizeCount = exportedTeams.filter(
    (t) => t.award.prizePosition === 'first' && t.award.winnerConfirmed
  ).length;
  const secondPrizeCount = exportedTeams.filter(
    (t) => t.award.prizePosition === 'second' && t.award.winnerConfirmed
  ).length;

  if (isConfirmed && (firstPrizeCount !== 1 || secondPrizeCount !== 1)) {
    errors.push(
      `Confirmed results must have exactly 1 First Prize and 1 Second Prize winner (found ${firstPrizeCount} first, ${secondPrizeCount} second).`
    );
  }

  const payload = {
    schemaVersion: OFFICIAL_RESULTS_SCHEMA_VERSION,
    eventId: PYTHON_CLASH_EVENT_ID,
    eventName: 'Python Clash',
    organizer: 'DEXUS',
    resultStatus,
    exportedAt: toIsoTimestampOrNull(exportedAt) || new Date().toISOString(),
    competition: {
      totalTeams: exportedTeams.length,
      maximumJudgeScore,
      prizes: {
        first: DEXUS_PRIZE_POINTS.FIRST_PRIZE,
        second: DEXUS_PRIZE_POINTS.SECOND_PRIZE,
        others: 0,
      },
    },
    teams: exportedTeams,
  };

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    summary: {
      totalTeams: exportedTeams.length,
      firstPrizeCount,
      secondPrizeCount,
      resultStatus,
      exportedAt: payload.exportedAt,
    },
    payload,
  };
}
