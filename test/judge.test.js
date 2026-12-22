import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateScoreInput,
  validateWinnerSelection,
  validateTwoWinnersSelection,
} from '../src/utils/judgeValidation.js';
import {
  QUESTION_COMPLEXITY_RUBRIC,
  calculateTeamEvaluationTotals,
  computeFifthQuestionCompletionMs,
  computeQuestionTestMarks,
  rankTeamsForJudging,
  reconcileQuestionProgressForJudging,
  validateTeamEvaluationForFinal,
} from '../src/utils/judgeScoring.js';
import { QUESTIONS } from '../src/data/questions.js';

test('validateScoreInput rejects empty, non-numeric, negative, and over-max scores', () => {
  assert.equal(validateScoreInput('', 100).valid, false);
  assert.equal(validateScoreInput('abc', 100).valid, false);
  assert.equal(validateScoreInput('-5', 100).valid, false);
  assert.equal(validateScoreInput('101', 100).valid, false);
  assert.equal(validateScoreInput('51', 50).valid, false);
});

test('validateScoreInput accepts boundary and decimal numeric scores within configured max', () => {
  assert.deepEqual(validateScoreInput('0', 100), { valid: true, value: 0 });
  assert.deepEqual(validateScoreInput('100', 100), { valid: true, value: 100 });
  assert.deepEqual(validateScoreInput('42.5', 50), { valid: true, value: 42.5 });
});

test('validateWinnerSelection requires three distinct selected teams', () => {
  assert.equal(
    validateWinnerSelection({
      firstPlaceId: 't1',
      secondPlaceId: 't2',
      thirdPlaceId: '',
    }).valid,
    false
  );
  assert.equal(
    validateWinnerSelection({
      firstPlaceId: 't1',
      secondPlaceId: 't1',
      thirdPlaceId: 't3',
    }).valid,
    false
  );
  assert.deepEqual(
    validateWinnerSelection({
      firstPlaceId: 't1',
      secondPlaceId: 't2',
      thirdPlaceId: 't3',
    }),
    { valid: true, error: '' }
  );
});

test('validateTwoWinnersSelection requires two distinct teams', () => {
  assert.equal(
    validateTwoWinnersSelection({ firstPlaceId: 't1', secondPlaceId: '' }).valid,
    false
  );
  assert.equal(
    validateTwoWinnersSelection({ firstPlaceId: 't1', secondPlaceId: 't1' })
      .valid,
    false
  );
  assert.deepEqual(
    validateTwoWinnersSelection({ firstPlaceId: 't1', secondPlaceId: 't2' }),
    { valid: true, error: '' }
  );
});

test('computeQuestionTestMarks calculates decimal test-case marks accurately', () => {
  assert.equal(computeQuestionTestMarks(25, 25), 10);
  assert.equal(computeQuestionTestMarks(0, 25), 0);
  assert.equal(computeQuestionTestMarks(17, 25), 6.8);
  assert.equal(computeQuestionTestMarks(30, 25), 10);
});

test('calculateTeamEvaluationTotals computes exact 100-mark breakdown', () => {
  const progressByQ = {};
  const questionEvaluations = {};
  for (const r of QUESTION_COMPLEXITY_RUBRIC) {
    progressByQ[r.questionId] = {
      accepted: true,
      passedTestCases: 25,
      totalTestCases: 25,
    };
    questionEvaluations[r.questionId] = {
      timeTier: 'optimal',
      spaceTier: 'optimal',
      observedTime: r.optimalTime,
      observedSpace: r.optimalSpace,
    };
  }
  const evaluation = {
    questionEvaluations,
    explanation: { overall: '20' },
  };

  assert.equal(validateTeamEvaluationForFinal(evaluation).valid, true);
  const totals = calculateTeamEvaluationTotals(evaluation, progressByQ);
  assert.equal(totals.testCaseTotal, 50);
  assert.equal(totals.timeComplexityTotal, 20);
  assert.equal(totals.spaceComplexityTotal, 10);
  assert.equal(totals.explanationTotal, 20);
  assert.equal(totals.finalScore, 100);

  // Decimal and boundary validation for single Overall Participant Explanation (0-20)
  assert.equal(
    validateTeamEvaluationForFinal({
      questionEvaluations,
      explanation: { overall: '17.5' },
    }).valid,
    true
  );
  assert.equal(
    validateTeamEvaluationForFinal({
      questionEvaluations,
      explanation: { overall: '21' },
    }).valid,
    false
  );
  assert.equal(
    validateTeamEvaluationForFinal({
      questionEvaluations,
      explanation: { overall: '-1' },
    }).valid,
    false
  );
  assert.equal(
    validateTeamEvaluationForFinal({
      questionEvaluations,
      explanation: { overall: '' },
    }).valid,
    false
  );

  // Backward compatibility for legacy 3-part historical records
  const legacyTotals = calculateTeamEvaluationTotals(
    {
      questionEvaluations,
      explanation: { approach: '10', complexity: '5', edgeCases: '4' },
    },
    progressByQ
  );
  assert.equal(legacyTotals.explanationTotal, 19);
  assert.equal(legacyTotals.finalScore, 99);
});

test('computeFifthQuestionCompletionMs uses max accepted timestamp of all 5 questions', () => {
  const progressByQ = {
    q1: { accepted: true, acceptedAtMs: 1000 },
    q2: { accepted: true, acceptedAtMs: 3000 },
    q3: { accepted: true, acceptedAtMs: 2000 },
    q4: { accepted: true, acceptedAtMs: 5000 },
    q5: { accepted: true, acceptedAtMs: 4000 },
  };
  assert.deepEqual(computeFifthQuestionCompletionMs(progressByQ), {
    allFiveCompleted: true,
    fifthCompletionAtMs: 5000,
  });
  progressByQ.q5.accepted = false;
  assert.deepEqual(computeFifthQuestionCompletionMs(progressByQ), {
    allFiveCompleted: false,
    fifthCompletionAtMs: null,
  });
});

test('rankTeamsForJudging sorts by score desc, then earlier 5th-Q completion, and flags exact ties', () => {
  const ranked = rankTeamsForJudging([
    {
      teamId: 't-late',
      teamName: 'Late',
      scoringStatus: 'completed',
      totalScore: 90,
      allFiveCompleted: true,
      fifthCompletionAtMs: 20000,
    },
    {
      teamId: 't-early',
      teamName: 'Early',
      scoringStatus: 'completed',
      totalScore: 90,
      allFiveCompleted: true,
      fifthCompletionAtMs: 10000,
    },
    {
      teamId: 't-top',
      teamName: 'Top',
      scoringStatus: 'completed',
      totalScore: 95,
      allFiveCompleted: true,
      fifthCompletionAtMs: 30000,
    },
    {
      teamId: 't-tie-a',
      teamName: 'Tie A',
      scoringStatus: 'completed',
      totalScore: 80,
      allFiveCompleted: true,
      fifthCompletionAtMs: 15000,
    },
    {
      teamId: 't-tie-b',
      teamName: 'Tie B',
      scoringStatus: 'completed',
      totalScore: 80,
      allFiveCompleted: true,
      fifthCompletionAtMs: 15000,
    },
  ]);

  assert.deepEqual(
    ranked.map((r) => [r.teamId, r.rank, r.tieNeedsJudgeDecision]),
    [
      ['t-top', 1, false],
      ['t-early', 2, false],
      ['t-late', 3, false],
      ['t-tie-a', 4, true],
      ['t-tie-b', 4, true],
    ]
  );
});

test('reconcileQuestionProgressForJudging preserves submitted code, drafts, and test results when timer expires', () => {
  const q1 = QUESTIONS[0];
  const q2 = QUESTIONS[1];
  const q3 = QUESTIONS[2];
  const q4 = QUESTIONS[3];

  // 1. Accepted submission when timer expired
  const r1 = reconcileQuestionProgressForJudging({
    question: q1,
    progressDoc: {
      accepted: true,
      acceptedCode: 'def second_largest(nums: list[int]) -> int:\n    return 8',
      passedTestCases: 25,
      totalTestCases: 25,
      acceptedAt: 10000,
    },
    attemptsForQ: [],
    sessionTimeExpired: true,
  });
  assert.equal(r1.submissionStatusKey, 'submitted_accepted');
  assert.equal(r1.submissionStatusLabel, 'Submitted Successfully');
  assert.equal(r1.timeExpired, true);
  assert.equal(r1.passedTestCases, 25);
  assert.match(r1.code, /return 8/);

  // 2. Saved draft, not submitted when timer expired
  const r2 = reconcileQuestionProgressForJudging({
    question: q2,
    progressDoc: {
      code: 'def move_zeroes(nums: list[int]) -> list[int]:\n    return [1, 0]',
      status: 'ATTEMPTED',
    },
    attemptsForQ: [],
    sessionTimeExpired: true,
  });
  assert.equal(r2.submissionStatusKey, 'draft_not_submitted');
  assert.equal(r2.submissionStatusLabel, 'Saved Draft, Not Submitted');
  assert.equal(r2.timeExpired, true);
  assert.match(r2.code, /return \[1, 0\]/);

  // 3. Submission attempt recovered from attempts collection even if progress doc is empty
  const r3 = reconcileQuestionProgressForJudging({
    question: q3,
    progressDoc: {},
    attemptsForQ: [
      {
        submittedCode: 'def max_consecutive_ones(nums: list[int]) -> int:\n    return 1',
        accepted: false,
        passedTestCases: 14,
        totalTestCases: 25,
        clientSubmittedAt: 12000,
      },
    ],
    sessionTimeExpired: true,
  });
  assert.equal(r3.submissionStatusKey, 'submitted_failed');
  assert.equal(r3.passedTestCases, 14);
  assert.equal(r3.totalTestCases, 25);
  assert.match(r3.code, /return 1/);

  // 4. Not attempted when timer expired
  const r4 = reconcileQuestionProgressForJudging({
    question: q4,
    progressDoc: {},
    attemptsForQ: [],
    sessionTimeExpired: true,
  });
  assert.equal(r4.submissionStatusKey, 'not_attempted');
  assert.equal(r4.submissionStatusLabel, 'Not Attempted');
  assert.equal(r4.timeExpired, true);
});
