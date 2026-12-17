/**
 * Pure validation helpers for DEXUS Judge Scoring & Winner Selection.
 */

export function validateScoreInput(rawValue, maxScore = 100) {
  const limit = Number(maxScore);
  if (!Number.isFinite(limit) || limit <= 0) {
    return { valid: false, error: 'Scoring maximum is not configured.' };
  }

  const str = String(rawValue ?? '').trim();
  if (!str) {
    return { valid: false, error: 'Enter a score before saving.' };
  }

  if (!/^-?\d+(\.\d+)?$/.test(str)) {
    return { valid: false, error: 'Enter a valid numeric score.' };
  }

  const num = Number(str);
  if (!Number.isFinite(num)) {
    return { valid: false, error: 'Enter a valid numeric score.' };
  }
  if (num < 0) {
    return { valid: false, error: 'Score cannot be negative.' };
  }
  if (num > limit) {
    return {
      valid: false,
      error: `Score cannot exceed the maximum (${limit}).`,
    };
  }

  return { valid: true, value: num };
}

export function validateWinnerSelection({
  firstPlaceId,
  secondPlaceId,
  thirdPlaceId,
}) {
  if (!firstPlaceId || !secondPlaceId || !thirdPlaceId) {
    return {
      valid: false,
      error: 'Select First, Second, and Third place teams before continuing.',
    };
  }
  const unique = new Set([firstPlaceId, secondPlaceId, thirdPlaceId]);
  if (unique.size !== 3) {
    return {
      valid: false,
      error: 'First, Second, and Third place must each be a different team.',
    };
  }
  return { valid: true, error: '' };
}

export function validateTwoWinnersSelection({ firstPlaceId, secondPlaceId }) {
  if (!firstPlaceId || !secondPlaceId) {
    return {
      valid: false,
      error: 'Select both First Place and Second Place teams before continuing.',
    };
  }
  if (firstPlaceId === secondPlaceId) {
    return {
      valid: false,
      error: 'First Place and Second Place must be two different teams.',
    };
  }
  return { valid: true, error: '' };
}
