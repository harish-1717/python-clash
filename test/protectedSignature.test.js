import test from 'node:test';
import assert from 'node:assert/strict';

// Pure JS mirror of ProtectedPythonEditor helpers to verify movable signature invariants
function ensureProtectedSignature(code, functionSignature, starterBody) {
  const sig = functionSignature.trimEnd();
  if (typeof code !== 'string' || code.trim().length === 0) {
    return `${sig}\n${starterBody}`;
  }
  const lines = code.split('\n');
  if (lines.some((line) => line === sig)) {
    return code;
  }
  return `${sig}\n${code}`;
}

function formatPythonSolution(code, functionSignature, starterBody) {
  const safe = ensureProtectedSignature(code, functionSignature, starterBody);
  return safe
    .split('\n')
    .map((line) => line.replace(/\t/g, '    ').replace(/\s+$/g, ''))
    .join('\n');
}

test('ensureProtectedSignature preserves imports and helper functions above the signature', () => {
  const sig = 'def rank_top_contributors(events, k):';
  const starter = '    # Write your solution here\n    pass';
  const userCode = [
    'import math',
    'from collections import defaultdict',
    '',
    'def helper(x):',
    '    return x * 2',
    '',
    'def rank_top_contributors(events, k):',
    '    return []',
  ].join('\n');

  assert.equal(ensureProtectedSignature(userCode, sig, starter), userCode);
});

test('formatPythonSolution converts tabs to 4 spaces without indenting top-level imports or helpers', () => {
  const sig = 'def min_servers_required(intervals):';
  const starter = '    pass';
  const raw = 'import heapq\n\ndef helper():\n\treturn 1\n\ndef min_servers_required(intervals):\n\treturn 0   ';
  const expected = 'import heapq\n\ndef helper():\n    return 1\n\ndef min_servers_required(intervals):\n    return 0';
  assert.equal(formatPythonSolution(raw, sig, starter), expected);
});
