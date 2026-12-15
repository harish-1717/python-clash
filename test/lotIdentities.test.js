import test from 'node:test';
import assert from 'node:assert/strict';
import { getLotIdentity, resolveTeamLot } from '../src/data/lotIdentities.js';

test('getLotIdentity resolves distinct team emblems and colors', () => {
  const scorpions = getLotIdentity('SCORPIONS');
  const thunderbird = getLotIdentity('THUNDERBIRD');
  const beyonders = getLotIdentity('BEYONDERS');
  const frostWolves = getLotIdentity('Frost Wolves');

  assert.equal(scorpions.id, 'scorpions');
  assert.equal(thunderbird.id, 'thunderbird');
  assert.equal(beyonders.id, 'beyonders');
  assert.equal(frostWolves.id, 'frost-wolves');
  assert.notEqual(scorpions.primaryColor, thunderbird.primaryColor);
  assert.notEqual(thunderbird.primaryColor, beyonders.primaryColor);
});

test('resolveTeamLot prefers explicit lot fields and falls back gracefully', () => {
  assert.equal(resolveTeamLot({ lot: 'phoenix', teamName: 'SCORPIONS' }), 'phoenix');
  assert.equal(resolveTeamLot({ teamName: 'THUNDERBIRD' }), 'THUNDERBIRD');
  assert.equal(resolveTeamLot(null), '');
});
