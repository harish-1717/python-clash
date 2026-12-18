import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEXUS_PRIZE_POINTS,
  PYTHON_CLASH_EVENT_ID,
  buildDexusEventResultsPayload,
  resolveTeamDexusPoints,
} from '../src/utils/dexusPoints.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test('buildDexusEventResultsPayload assigns 20 points to First Prize and 10 to Second Prize', () => {
  const payload = buildDexusEventResultsPayload({
    firstPlace: {
      teamId: 'team-phoenix',
      teamName: 'Phoenix',
      college: 'ABC College',
      points: 999, // must be ignored
    },
    secondPlace: {
      teamId: 'team-titans',
      teamName: 'Titans',
      college: 'XYZ College',
      points: 500, // must be ignored
    },
    judgeUser: { uid: 'judge-1', email: 'judge@example.com' },
    judgeName: 'Lead Judge',
    clientAwardedAt: '2026-12-18T10:00:00.000Z',
  });

  assert.equal(payload.eventId, PYTHON_CLASH_EVENT_ID);
  assert.equal(payload.finalized, true);
  assert.equal(payload.firstPlace.teamId, 'team-phoenix');
  assert.equal(payload.firstPlace.prize, 'First Prize');
  assert.equal(payload.firstPlace.position, 1);
  assert.equal(payload.firstPlace.points, DEXUS_PRIZE_POINTS.FIRST_PRIZE);
  assert.equal(payload.firstPlace.points, 20);

  assert.equal(payload.secondPlace.teamId, 'team-titans');
  assert.equal(payload.secondPlace.prize, 'Second Prize');
  assert.equal(payload.secondPlace.position, 2);
  assert.equal(payload.secondPlace.points, DEXUS_PRIZE_POINTS.SECOND_PRIZE);
  assert.equal(payload.secondPlace.points, 10);

  assert.deepEqual(payload.teamPoints, {
    'team-phoenix': 20,
    'team-titans': 10,
  });
  assert.equal(payload.results.length, 2);
  assert.equal(payload.results[0].points, 20);
  assert.equal(payload.results[1].points, 10);
});

test('buildDexusEventResultsPayload rejects missing or duplicate teams', () => {
  assert.throws(
    () =>
      buildDexusEventResultsPayload({
        firstPlace: { teamId: 'team-a', teamName: 'A' },
        secondPlace: { teamId: 'team-a', teamName: 'A' },
      }),
    /different teams/i
  );

  assert.throws(
    () =>
      buildDexusEventResultsPayload({
        firstPlace: { teamId: 'team-a', teamName: 'A' },
        secondPlace: null,
      }),
    /required/i
  );
});

test('resolveTeamDexusPoints resolves 20/10 for winners and null for non-winners', () => {
  const eventResults = buildDexusEventResultsPayload({
    firstPlace: { teamId: 'team-1', teamName: 'Phoenix' },
    secondPlace: { teamId: 'team-2', teamName: 'Titans' },
    judgeUser: { uid: 'j1' },
  });

  assert.deepEqual(
    resolveTeamDexusPoints({ eventResults, finalWinners: null, teamId: 'team-1' }),
    { prize: 'First Prize', position: 1, points: 20 }
  );
  assert.deepEqual(
    resolveTeamDexusPoints({ eventResults, finalWinners: null, teamId: 'team-2' }),
    { prize: 'Second Prize', position: 2, points: 10 }
  );
  assert.equal(
    resolveTeamDexusPoints({ eventResults, finalWinners: null, teamId: 'team-3' }),
    null
  );

  // Fallback derivation from immutable finalWinners when eventResults is absent
  const finalWinners = {
    finalized: true,
    firstPlace: { teamId: 'team-1', teamName: 'Phoenix', score: 94 },
    secondPlace: { teamId: 'team-2', teamName: 'Titans', score: 89 },
  };
  assert.deepEqual(
    resolveTeamDexusPoints({ eventResults: null, finalWinners, teamId: 'team-1' }),
    { prize: 'First Prize', position: 1, points: 20 }
  );
  assert.deepEqual(
    resolveTeamDexusPoints({ eventResults: null, finalWinners, teamId: 'team-2' }),
    { prize: 'Second Prize', position: 2, points: 10 }
  );
});

test('firestore.rules enforces admin-only read and immutable 20/10 points on dexusEventResults', () => {
  const rulesPath = path.resolve(__dirname, '../firestore.rules');
  const rules = fs.readFileSync(rulesPath, 'utf8');

  assert.match(rules, /match \/dexusEventResults\/\{eventId\}/);
  assert.match(rules, /allow read: if isAdmin\(\);/);
  assert.match(rules, /request\.resource\.data\.firstPlace\.points == 20/);
  assert.match(rules, /request\.resource\.data\.secondPlace\.points == 10/);
  assert.match(rules, /allow update, delete: if false;/);
});
