/**
 * Pure 100-mark judging rubric, score calculation, and automatic ranking engine
 * for DEXUS Python Clash.
 */

export const QUESTION_COMPLEXITY_RUBRIC = [
  {
    questionId: 'q1',
    number: 1,
    title: 'Second Largest Distinct Number',
    optimalTime: 'O(n)',
    optimalSpace: 'O(1)',
    timeHint: 'Single pass tracking largest and second largest distinct values',
    spaceHint: 'Constant extra variables only',
  },
  {
    questionId: 'q2',
    number: 2,
    title: 'Move Zeroes to the End',
    optimalTime: 'O(n)',
    optimalSpace: 'O(1)',
    timeHint: 'Two-pointer single pass',
    spaceHint: 'In-place swap or minimal constant pointers',
  },
  {
    questionId: 'q3',
    number: 3,
    title: 'Maximum Consecutive Ones',
    optimalTime: 'O(n)',
    optimalSpace: 'O(1)',
    timeHint: 'Single pass tracking current and max streak of 1s',
    spaceHint: 'Constant counter variables only',
  },
  {
    questionId: 'q4',
    number: 4,
    title: 'Array Rotation',
    optimalTime: 'O(n)',
    optimalSpace: 'O(1)',
    timeHint: 'Three-reversal rotation using k % n',
    spaceHint: 'In-place reversal with O(1) extra space',
  },
  {
    questionId: 'q5',
    number: 5,
    title: 'Sort 0s, 1s and 2s',
    optimalTime: 'O(n)',
    optimalSpace: 'O(1)',
    timeHint: 'Dutch National Flag three-pointer single pass',
    spaceHint: 'In-place three-way partitioning with O(1) extra space',
  },
];

export const TIME_COMPLEXITY_TIERS = [
  {
    id: 'optimal',
    label: 'Optimal',
    marks: 4,
    description: 'Matches optimal time complexity',
  },
  {
    id: 'one_slower',
    label: 'One level slower',
    marks: 2,
    description: 'e.g. O(n log n) instead of O(n)',
  },
  {
    id: 'significantly_slower',
    label: 'Significantly slower',
    marks: 1,
    description: 'e.g. O(n^2) nested loops',
  },
  {
    id: 'incorrect',
    label: 'Incorrect / unacceptable',
    marks: 0,
    description: 'Fails core algorithmic requirement',
  },
];

export const SPACE_COMPLEXITY_TIERS = [
  {
    id: 'optimal',
    label: 'Optimal',
    marks: 2,
    description: 'Matches optimal auxiliary space',
  },
  {
    id: 'non_optimal',
    label: 'Non-optimal',
    marks: 1,
    description: 'Uses extra unnecessary memory',
  },
  {
    id: 'unacceptable',
    label: 'Unacceptable',
    marks: 0,
    description: 'Excessive or invalid memory usage',
  },
];

export const EXPLANATION_MAX_MARKS = 20;

export const EXPLANATION_CRITERIA = [
  {
    key: 'overall',
    label: 'Overall Participant Explanation',
    maxMarks: EXPLANATION_MAX_MARKS,
  },
];

export function roundMarks(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100) / 100;
}

/**
 * Marks = (Passed test cases / Total test cases) * 10 (max 10 per question).
 */
export function computeQuestionTestMarks(passedTestCases, totalTestCases) {
  const total = Number(totalTestCases);
  if (!Number.isFinite(total) || total <= 0) return 0;
  const passed = Math.min(total, Math.max(0, Number(passedTestCases) || 0));
  return roundMarks((passed / total) * 10);
}

export function getTimeTierMarks(tierId) {
  const found = TIME_COMPLEXITY_TIERS.find((t) => t.id === tierId);
  return found ? found.marks : null;
}

export function getSpaceTierMarks(tierId) {
  const found = SPACE_COMPLEXITY_TIERS.find((t) => t.id === tierId);
  return found ? found.marks : null;
}

export function createEmptyEvaluationState() {
  const questionEvaluations = {};
  for (const q of QUESTION_COMPLEXITY_RUBRIC) {
    questionEvaluations[q.questionId] = {
      timeTier: '',
      spaceTier: '',
    };
  }
  return {
    questionEvaluations,
    explanation: {
      overall: '',
    },
  };
}

/**
 * Reconciles saved draft progress, submission attempt records, and timer-expiration
 * status for a single question so judges always see code and test results even
 * after the participant's timer expires.
 */
export function reconcileQuestionProgressForJudging({
  question,
  progressDoc = {},
  attemptsForQ = [],
  finalReportQ = null,
  sessionTimeExpired = false,
  toMillis = (v) => (typeof v === 'number' ? v : null),
}) {
  const starterCode = `${question.functionSignature}\n${question.starterBody}`;
  const sortedAttempts = [...attemptsForQ].sort(
    (a, b) =>
      (toMillis(b.clientSubmittedAt) || 0) -
      (toMillis(a.clientSubmittedAt) || 0)
  );
  const latestAttempt = sortedAttempts[0] || null;
  const acceptedAttempt = sortedAttempts.find((a) => Boolean(a.accepted)) || null;

  const accepted = Boolean(
    progressDoc.accepted ||
      progressDoc.status === 'ACCEPTED' ||
      acceptedAttempt ||
      finalReportQ?.accepted ||
      finalReportQ?.status === 'ACCEPTED'
  );

  const hasSubmission = Boolean(
    accepted ||
      latestAttempt ||
      progressDoc.lastSubmittedAt ||
      (progressDoc.totalSubmissionAttempts || 0) > 0 ||
      (finalReportQ?.totalSubmissionAttempts || 0) > 0 ||
      finalReportQ?.lastSubmittedAt
  );

  const rawDraftCode =
    typeof progressDoc.code === 'string' ? progressDoc.code : '';
  const hasModifiedDraft =
    Boolean(rawDraftCode.trim()) &&
    rawDraftCode.trim() !== starterCode.trim();

  const finalCode =
    typeof finalReportQ?.finalCode === 'string' &&
    finalReportQ.finalCode.trim() !== starterCode.trim()
      ? finalReportQ.finalCode
      : null;

  const submittedCode =
    (accepted
      ? progressDoc.acceptedCode || acceptedAttempt?.submittedCode || finalCode
      : null) ||
    latestAttempt?.submittedCode ||
    (hasSubmission && hasModifiedDraft ? rawDraftCode : null) ||
    (hasSubmission ? finalCode : null);

  const displayCode =
    submittedCode ||
    (hasModifiedDraft ? rawDraftCode : '') ||
    finalCode ||
    starterCode;

  const totalTestCases =
    (typeof progressDoc.totalTestCases === 'number' &&
    progressDoc.totalTestCases > 0
      ? progressDoc.totalTestCases
      : null) ||
    (typeof finalReportQ?.totalTestCases === 'number' &&
    finalReportQ.totalTestCases > 0
      ? finalReportQ.totalTestCases
      : null) ||
    (typeof latestAttempt?.totalTestCases === 'number' &&
    latestAttempt.totalTestCases > 0
      ? latestAttempt.totalTestCases
      : null) ||
    question.submissionTestCases.length;

  const bestAttemptPassed = sortedAttempts.reduce(
    (max, a) => Math.max(max, Number(a.passedTestCases) || 0),
    0
  );

  const passedTestCases = accepted
    ? totalTestCases
    : Math.min(
        totalTestCases,
        Math.max(
          0,
          Number(progressDoc.passedTestCases) || 0,
          Number(finalReportQ?.passedTestCases) || 0,
          bestAttemptPassed
        )
      );

  let submissionStatusKey = 'not_attempted';
  let submissionStatusLabel = 'Not Attempted';

  if (accepted) {
    submissionStatusKey = 'submitted_accepted';
    submissionStatusLabel = 'Submitted Successfully';
  } else if (hasSubmission) {
    submissionStatusKey = 'submitted_failed';
    submissionStatusLabel = 'Submitted (Partial / Not Accepted)';
  } else if (hasModifiedDraft || finalCode) {
    submissionStatusKey = 'draft_not_submitted';
    submissionStatusLabel = 'Saved Draft, Not Submitted';
  }

  return {
    questionId: question.questionId,
    code: displayCode,
    hasWrittenCode: Boolean(submittedCode || hasModifiedDraft || finalCode),
    status: accepted
      ? 'ACCEPTED'
      : progressDoc.status || finalReportQ?.status || 'NOT ATTEMPTED',
    submissionStatusKey,
    submissionStatusLabel,
    timeExpired: Boolean(sessionTimeExpired),
    accepted,
    passedTestCases,
    totalTestCases,
    acceptedAtMs:
      toMillis(progressDoc.acceptedAt) ||
      toMillis(acceptedAttempt?.clientSubmittedAt) ||
      toMillis(finalReportQ?.acceptedAt) ||
      null,
    lastSubmittedAtMs:
      toMillis(progressDoc.lastSubmittedAt) ||
      toMillis(latestAttempt?.clientSubmittedAt) ||
      toMillis(finalReportQ?.lastSubmittedAt) ||
      null,
    totalSubmissionAttempts: Math.max(
      progressDoc.totalSubmissionAttempts || 0,
      finalReportQ?.totalSubmissionAttempts || 0,
      sortedAttempts.length
    ),
  };
}

/**
 * Computes full 100-mark breakdown from verified question progress + judge evaluation.
 */
export function calculateTeamEvaluationTotals(
  evaluation,
  questionProgressByQ = {}
) {
  const evalObj = evaluation || createEmptyEvaluationState();
  const qEvals = evalObj.questionEvaluations || {};
  const exp = evalObj.explanation || {};

  let testCaseTotal = 0;
  let timeComplexityTotal = 0;
  let spaceComplexityTotal = 0;
  const perQuestion = {};

  for (const rubric of QUESTION_COMPLEXITY_RUBRIC) {
    const qId = rubric.questionId;
    const prog = questionProgressByQ[qId] || {};
    const totalCases = Number(prog.totalTestCases) || 25;
    const passedCases = prog.accepted
      ? totalCases
      : Math.min(totalCases, Math.max(0, Number(prog.passedTestCases) || 0));

    const testMarks = computeQuestionTestMarks(passedCases, totalCases);
    const qEval = qEvals[qId] || {};
    const timeMarks = getTimeTierMarks(qEval.timeTier);
    const spaceMarks = getSpaceTierMarks(qEval.spaceTier);

    testCaseTotal += testMarks;
    timeComplexityTotal += timeMarks ?? 0;
    spaceComplexityTotal += spaceMarks ?? 0;

    perQuestion[qId] = {
      questionId: qId,
      number: rubric.number,
      title: rubric.title,
      passedCases,
      totalCases,
      accepted: Boolean(prog.accepted),
      testMarks,
      timeTier: qEval.timeTier || '',
      timeMarks: timeMarks ?? 0,
      timeEvaluated: timeMarks !== null,
      observedTime: qEval.observedTime || '',
      timeRemarks: qEval.timeRemarks || '',
      spaceTier: qEval.spaceTier || '',
      spaceMarks: spaceMarks ?? 0,
      spaceEvaluated: spaceMarks !== null,
      observedSpace: qEval.observedSpace || '',
      remarks: qEval.remarks || '',
      questionTotal: roundMarks(
        testMarks + (timeMarks ?? 0) + (spaceMarks ?? 0)
      ),
    };
  }

  const parseExp = (val, max) => {
    const str = String(val ?? '').trim();
    if (!str || !/^\d+(\.\d+)?$/.test(str)) return null;
    const num = Number(str);
    if (!Number.isFinite(num) || num < 0 || num > max) return null;
    return roundMarks(num);
  };

  const overallMarks = parseExp(exp.overall, EXPLANATION_MAX_MARKS);

  // Backward compatibility for historical records that used the 3-part breakdown
  const hasLegacyParts =
    overallMarks === null &&
    (exp.approach !== undefined ||
      exp.complexity !== undefined ||
      exp.edgeCases !== undefined);

  const approachMarks = hasLegacyParts ? parseExp(exp.approach, 10) : null;
  const complexityMarks = hasLegacyParts ? parseExp(exp.complexity, 5) : null;
  const edgeCasesMarks = hasLegacyParts ? parseExp(exp.edgeCases, 5) : null;

  const explanationTotal =
    overallMarks !== null
      ? overallMarks
      : hasLegacyParts
        ? roundMarks(
            (approachMarks ?? 0) +
              (complexityMarks ?? 0) +
              (edgeCasesMarks ?? 0)
          )
        : 0;

  testCaseTotal = roundMarks(testCaseTotal);
  timeComplexityTotal = roundMarks(timeComplexityTotal);
  spaceComplexityTotal = roundMarks(spaceComplexityTotal);

  const finalScore = roundMarks(
    testCaseTotal +
      timeComplexityTotal +
      spaceComplexityTotal +
      explanationTotal
  );

  return {
    perQuestion,
    testCaseTotal,
    timeComplexityTotal,
    spaceComplexityTotal,
    explanationBreakdown: {
      overall: overallMarks !== null ? overallMarks : explanationTotal,
    },
    explanationTotal,
    finalScore,
  };
}

/**
 * Validates that all 5 questions and all 3 overall explanation criteria
 * have been evaluated before final submission.
 */
export function validateTeamEvaluationForFinal(evaluation) {
  const evalObj = evaluation || {};
  const qEvals = evalObj.questionEvaluations || {};
  const exp = evalObj.explanation || {};

  for (const rubric of QUESTION_COMPLEXITY_RUBRIC) {
    const qEval = qEvals[rubric.questionId] || {};
    if (getTimeTierMarks(qEval.timeTier) === null) {
      return {
        valid: false,
        error: `Select a Time Complexity evaluation for Q${rubric.number} (${rubric.title}).`,
      };
    }
    if (getSpaceTierMarks(qEval.spaceTier) === null) {
      return {
        valid: false,
        error: `Select a Space Complexity evaluation for Q${rubric.number} (${rubric.title}).`,
      };
    }
  }

  const rawOverall = String(exp.overall ?? '').trim();
  const hasLegacyParts =
    !rawOverall &&
    (exp.approach !== undefined ||
      exp.complexity !== undefined ||
      exp.edgeCases !== undefined);

  if (hasLegacyParts) {
    const legacyChecks = [
      { key: 'approach', maxMarks: 10, label: 'Approach' },
      { key: 'complexity', maxMarks: 5, label: 'Complexity' },
      { key: 'edgeCases', maxMarks: 5, label: 'Edge Cases' },
    ];
    for (const crit of legacyChecks) {
      const raw = String(exp[crit.key] ?? '').trim();
      if (!raw || !/^\d+(\.\d+)?$/.test(raw)) {
        return {
          valid: false,
          error: `Enter valid marks (0–${crit.maxMarks}) for "${crit.label}".`,
        };
      }
      const num = Number(raw);
      if (!Number.isFinite(num) || num < 0 || num > crit.maxMarks) {
        return {
          valid: false,
          error: `Marks for "${crit.label}" must be between 0 and ${crit.maxMarks}.`,
        };
      }
    }
    return { valid: true, error: '' };
  }

  if (!rawOverall || !/^-?\d+(\.\d+)?$/.test(rawOverall)) {
    return {
      valid: false,
      error: `Enter valid marks (0–${EXPLANATION_MAX_MARKS}) for "Overall Participant Explanation".`,
    };
  }
  const num = Number(rawOverall);
  if (!Number.isFinite(num) || num < 0 || num > EXPLANATION_MAX_MARKS) {
    return {
      valid: false,
      error: `Marks for "Overall Participant Explanation" must be between 0 and ${EXPLANATION_MAX_MARKS}.`,
    };
  }

  return { valid: true, error: '' };
}

/**
 * Returns the exact completion timestamp (ms) of the 5th accepted question,
 * or null if fewer than 5 questions are accepted.
 */
export function computeFifthQuestionCompletionMs(questionProgressByQ = {}) {
  const acceptedTimes = [];
  for (const rubric of QUESTION_COMPLEXITY_RUBRIC) {
    const prog = questionProgressByQ[rubric.questionId];
    if (!prog || !prog.accepted) {
      return { allFiveCompleted: false, fifthCompletionAtMs: null };
    }
    const ts =
      typeof prog.acceptedAtMs === 'number' && prog.acceptedAtMs > 0
        ? prog.acceptedAtMs
        : typeof prog.lastSubmittedAtMs === 'number' && prog.lastSubmittedAtMs > 0
          ? prog.lastSubmittedAtMs
          : null;
    if (ts !== null) {
      acceptedTimes.push(ts);
    }
  }

  if (acceptedTimes.length === 0) {
    return { allFiveCompleted: true, fifthCompletionAtMs: null };
  }

  return {
    allFiveCompleted: true,
    fifthCompletionAtMs: Math.max(...acceptedTimes),
  };
}

/**
 * Automatic ranking:
 * 1. Completed/scored teams ranked by higher total score first.
 * 2. If marks are equal, earlier completion timestamp of all 5 questions first.
 * 3. If completion timestamps are also equal (or unavailable), flag tieNeedsJudgeDecision.
 */
export function rankTeamsForJudging(teamEntries = []) {
  const rows = teamEntries.map((entry) => ({
    ...entry,
    scoringStatus: entry.scoringStatus || 'not_started',
    totalScore:
      typeof entry.totalScore === 'number' ? roundMarks(entry.totalScore) : null,
    allFiveCompleted: Boolean(entry.allFiveCompleted),
    fifthCompletionAtMs:
      typeof entry.fifthCompletionAtMs === 'number'
        ? entry.fifthCompletionAtMs
        : null,
  }));

  rows.sort((a, b) => {
    const aScored = a.totalScore !== null && a.scoringStatus === 'completed';
    const bScored = b.totalScore !== null && b.scoringStatus === 'completed';

    if (aScored && !bScored) return -1;
    if (!aScored && bScored) return 1;

    if (a.totalScore !== null && b.totalScore !== null) {
      if (b.totalScore !== a.totalScore) {
        return b.totalScore - a.totalScore;
      }
      // Marks are equal -> earlier 5th-question completion timestamp wins
      if (a.allFiveCompleted && !b.allFiveCompleted) return -1;
      if (!a.allFiveCompleted && b.allFiveCompleted) return 1;
      if (
        a.allFiveCompleted &&
        b.allFiveCompleted &&
        a.fifthCompletionAtMs !== null &&
        b.fifthCompletionAtMs !== null &&
        a.fifthCompletionAtMs !== b.fifthCompletionAtMs
      ) {
        return a.fifthCompletionAtMs - b.fifthCompletionAtMs;
      }
    } else if (a.totalScore !== null) {
      return -1;
    } else if (b.totalScore !== null) {
      return 1;
    }

    return (a.teamName || '').localeCompare(b.teamName || '');
  });

  let currentRank = 1;
  return rows.map((row, idx) => {
    const prev = idx > 0 ? rows[idx - 1] : null;
    const sameAsPrev =
      prev &&
      row.totalScore !== null &&
      prev.totalScore === row.totalScore &&
      row.allFiveCompleted === prev.allFiveCompleted &&
      row.fifthCompletionAtMs === prev.fifthCompletionAtMs;

    if (idx > 0 && row.totalScore !== null && !sameAsPrev) {
      currentRank = idx + 1;
    }

    const next = idx < rows.length - 1 ? rows[idx + 1] : null;
    const sameAsNext =
      next &&
      row.totalScore !== null &&
      next.totalScore === row.totalScore &&
      row.allFiveCompleted === next.allFiveCompleted &&
      row.fifthCompletionAtMs === next.fifthCompletionAtMs;

    const tieNeedsJudgeDecision = Boolean(sameAsPrev || sameAsNext);
    const tiedOnScoreOnly = Boolean(
      (prev &&
        row.totalScore !== null &&
        prev.totalScore === row.totalScore) ||
        (next &&
          row.totalScore !== null &&
          next.totalScore === row.totalScore)
    );

    return {
      ...row,
      rank: row.totalScore === null ? null : currentRank,
      tieNeedsJudgeDecision,
      tiedOnScoreOnly,
    };
  });
}
