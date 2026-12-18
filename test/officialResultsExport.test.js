import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OFFICIAL_RESULTS_SCHEMA_VERSION,
  buildOfficialResultsExport,
  normalizeTeamKey,
} from '../src/utils/officialResultsExport.js';

function makeFixtures() {
  const teams = [
    {
      id: 'anjac__bsc-it',
      teamId: 'anjac__bsc-it',
      teamName: '  Phoenix  ',
      email: 'Phoenix@Example.com',
      college: 'ANJAC',
      programme: 'B.Sc IT',
      uid: 'secret-firebase-uid-1',
      accountStatus: 'active',
      participants: [
        {
          participantId: 'PRT-1',
          name: 'Participant One',
          email: '  P1@Example.com ',
          mobile: '9999999999',
          individualProgramme: 'B.Sc IT',
        },
        {
          participantId: 'PRT-2',
          name: 'Participant Two',
          email: 'p2@example.com',
          individualProgramme: 'B.Sc IT',
          role: 'team_lead',
        },
      ],
    },
    {
      id: 'anjac__bca',
      teamId: 'anjac__bca',
      teamName: 'Titans',
      email: 'titans@example.com',
      college: 'ANJAC',
      programme: 'BCA',
      uid: 'secret-firebase-uid-2',
      accountStatus: 'active',
      participants: [
        {
          participantId: 'PRT-3',
          name: 'Participant Three',
          mobile: '8888888888',
          individualProgramme: 'BCA',
        },
      ],
    },
    {
      id: 'anjac__ds',
      teamId: 'anjac__ds',
      teamName: 'Beyonders',
      email: 'beyonders@example.com',
      college: 'ANJAC',
      programme: 'M.Sc DS',
      uid: 'secret-firebase-uid-3',
      accountStatus: 'active',
      participants: [
        {
          participantId: 'PRT-4',
          name: 'Participant Four',
          mobile: '7777777777',
          individualProgramme: 'M.Sc DS',
        },
      ],
    },
  ];

  const makePerQ = (qTotal) => ({
    q1: { questionTotal: qTotal },
    q2: { questionTotal: qTotal },
    q3: { questionTotal: qTotal },
    q4: { questionTotal: qTotal },
    q5: { questionTotal: qTotal },
  });

  const evaluationsByTeam = {
    'anjac__bsc-it': {
      teamId: 'anjac__bsc-it',
      scoringStatus: 'completed',
      score: 92,
      testCaseTotal: 50,
      timeComplexityTotal: 18,
      spaceComplexityTotal: 8,
      explanationTotal: 16,
      fifthCompletionAtMs: Date.parse('2026-12-18T05:10:00.000Z'),
      perQuestion: makePerQ(15.2),
    },
    anjac__bca: {
      teamId: 'anjac__bca',
      scoringStatus: 'completed',
      score: 84,
      testCaseTotal: 45,
      timeComplexityTotal: 16,
      spaceComplexityTotal: 8,
      explanationTotal: 15,
      fifthCompletionAtMs: Date.parse('2026-12-18T05:20:00.000Z'),
      perQuestion: makePerQ(13.8),
    },
    anjac__ds: {
      teamId: 'anjac__ds',
      scoringStatus: 'completed',
      score: 70,
      testCaseTotal: 40,
      timeComplexityTotal: 12,
      spaceComplexityTotal: 6,
      explanationTotal: 12,
      fifthCompletionAtMs: null,
      perQuestion: makePerQ(11.6),
    },
  };

  const rankedRows = [
    {
      teamId: 'anjac__bsc-it',
      rank: 1,
      fifthCompletionAtMs: Date.parse('2026-12-18T05:10:00.000Z'),
    },
    {
      teamId: 'anjac__bca',
      rank: 2,
      fifthCompletionAtMs: Date.parse('2026-12-18T05:20:00.000Z'),
    },
    { teamId: 'anjac__ds', rank: 3, fifthCompletionAtMs: null },
  ];

  const finalWinners = {
    finalized: true,
    clientSubmittedAt: '2026-12-18T06:00:00.000Z',
    firstPlace: { teamId: 'anjac__bsc-it', teamName: '  Phoenix  ', score: 92 },
    secondPlace: { teamId: 'anjac__bca', teamName: 'Titans', score: 84 },
  };

  const dexusEventResults = {
    eventId: 'python-clash',
    finalized: true,
    clientAwardedAt: '2026-12-18T06:00:00.000Z',
    firstPlace: { teamId: 'anjac__bsc-it', points: 20 },
    secondPlace: { teamId: 'anjac__bca', points: 10 },
  };

  return {
    teams,
    rankedRows,
    evaluationsByTeam,
    finalWinners,
    dexusEventResults,
  };
}

test('normalizeTeamKey trims, collapses whitespace, and lowercases', () => {
  assert.equal(normalizeTeamKey('  Phoenix  '), 'phoenix');
  assert.equal(normalizeTeamKey('Code   Wizards'), 'code wizards');
});

test('buildOfficialResultsExport produces valid schema v1 JSON with all teams, members, scores, and 20/10/0 points', () => {
  const fixtures = makeFixtures();
  const res = buildOfficialResultsExport({
    ...fixtures,
    exportedAt: '2026-12-18T07:00:00.000Z',
  });

  assert.equal(res.valid, true);
  assert.deepEqual(res.errors, []);

  const { payload } = res;
  assert.equal(payload.schemaVersion, OFFICIAL_RESULTS_SCHEMA_VERSION);
  assert.equal(payload.eventId, 'python-clash');
  assert.equal(payload.eventName, 'Python Clash');
  assert.equal(payload.organizer, 'DEXUS');
  assert.equal(payload.resultStatus, 'confirmed');
  assert.equal(payload.exportedAt, '2026-12-18T07:00:00.000Z');
  assert.deepEqual(payload.competition, {
    totalTeams: 3,
    maximumJudgeScore: 100,
    prizes: { first: 20, second: 10, others: 0 },
  });

  assert.equal(payload.teams.length, 3);

  const [first, second, third] = payload.teams;
  assert.equal(first.teamName, '  Phoenix  ');
  assert.equal(first.teamKey, 'phoenix');
  assert.equal(first.registration.collegeName, 'ANJAC');
  assert.equal(first.registration.department, 'B.Sc IT');
  assert.equal(first.registration.registrationStatus, 'registered');
  assert.equal(first.members.length, 2);
  assert.equal(first.members[0].name, 'Participant One');
  assert.equal(first.members[0].email, 'p1@example.com'); // trimmed & lowercased
  assert.equal(first.members[0].programme, 'B.Sc IT');
  assert.equal(first.members[0].role, null);
  assert.equal(first.members[1].email, 'p2@example.com');
  assert.equal(first.members[1].role, 'team_lead');

  // Solo-participant teams resolve actual registered email from team.email
  assert.equal(second.members[0].email, 'titans@example.com');
  assert.equal(third.members[0].email, 'beyonders@example.com');

  assert.equal(first.judging.judgeScore, 92);
  assert.equal(first.judging.rank, 1);
  assert.equal(first.judging.testCaseMarks, 50);
  assert.equal(first.judging.questionScores.question1, 15.2);
  assert.equal(first.judging.completionTimestamp, '2026-12-18T05:10:00.000Z');

  assert.deepEqual(first.award, {
    prizePosition: 'first',
    overallPoints: 20,
    winnerConfirmed: true,
    confirmedAt: '2026-12-18T06:00:00.000Z',
  });

  assert.deepEqual(second.award, {
    prizePosition: 'second',
    overallPoints: 10,
    winnerConfirmed: true,
    confirmedAt: '2026-12-18T06:00:00.000Z',
  });

  assert.deepEqual(third.award, {
    prizePosition: null,
    overallPoints: 0,
    winnerConfirmed: false,
    confirmedAt: null,
  });

  // Ensure no Firebase UIDs, passwords, or secrets appear anywhere in serialized JSON
  const serialized = JSON.stringify(payload);
  assert.equal(serialized.includes('secret-firebase-uid'), false);
  assert.equal(serialized.includes('password'), false);
});

test('buildOfficialResultsExport marks pending status and 0 points when winners are unconfirmed', () => {
  const fixtures = makeFixtures();
  const res = buildOfficialResultsExport({
    ...fixtures,
    finalWinners: null,
    dexusEventResults: null,
  });

  assert.equal(res.valid, true);
  assert.equal(res.payload.resultStatus, 'pending');
  assert.equal(res.summary.firstPrizeCount, 0);
  assert.equal(res.summary.secondPrizeCount, 0);
  assert.ok(res.warnings.length > 0);
  for (const t of res.payload.teams) {
    assert.equal(t.award.winnerConfirmed, false);
    assert.equal(t.award.prizePosition, null);
    assert.equal(t.award.overallPoints, 0);
  }
});

test('buildOfficialResultsExport blocks confirmed export on integrity errors', () => {
  const fixtures = makeFixtures();
  fixtures.evaluationsByTeam['anjac__ds'].scoringStatus = 'in_progress';

  const res = buildOfficialResultsExport(fixtures);
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => /finalized judge evaluation/i.test(e)));

  const dupFixtures = makeFixtures();
  dupFixtures.teams.push({ ...dupFixtures.teams[0] });
  const dupRes = buildOfficialResultsExport(dupFixtures);
  assert.equal(dupRes.valid, false);
  assert.ok(dupRes.errors.some((e) => /duplicate team/i.test(e)));

  // Multi-member team missing individual email must NOT substitute team.email
  const multiMissing = makeFixtures();
  delete multiMissing.teams[0].participants[0].email;
  const multiRes = buildOfficialResultsExport(multiMissing);
  assert.equal(multiRes.valid, false);
  assert.ok(
    multiRes.errors.some((e) => /Participant One.*missing a registered email/i.test(e))
  );

  // Duplicate member email across two different teams must be rejected
  const dupEmailFixtures = makeFixtures();
  dupEmailFixtures.teams[1].email = 'p2@example.com';
  const dupEmailRes = buildOfficialResultsExport(dupEmailFixtures);
  assert.equal(dupEmailRes.valid, false);
  assert.ok(
    dupEmailRes.errors.some((e) => /duplicate member email "p2@example\.com"/i.test(e))
  );
});
