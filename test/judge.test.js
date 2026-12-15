import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateScoreInput,
  validateWinnerSelection,
} from '../src/utils/judgeValidation.js';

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
