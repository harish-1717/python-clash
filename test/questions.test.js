import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { QUESTIONS } from '../src/data/questions.js';

const EXPECTED_SIGNATURES = {
  q1: 'def second_largest(nums: list[int]) -> int:',
  q2: 'def move_zeroes(nums: list[int]) -> list[int]:',
  q3: 'def max_consecutive_ones(nums: list[int]) -> int:',
  q4: 'def rotate_array(nums: list[int], k: int) -> list[int]:',
  q5: 'def sort_012(nums: list[int]) -> list[int]:',
};

const REFERENCE_SOLUTIONS = {
  q1: `
def second_largest(nums: list[int]) -> int:
    distinct = sorted(set(nums), reverse=True)
    return distinct[1] if len(distinct) >= 2 else -1
`,
  q2: `
def move_zeroes(nums: list[int]) -> list[int]:
    non_zero = [x for x in nums if x != 0]
    return non_zero + [0] * (len(nums) - len(non_zero))
`,
  q3: `
def max_consecutive_ones(nums: list[int]) -> int:
    best = 0
    cur = 0
    for x in nums:
        if x == 1:
            cur += 1
            if cur > best:
                best = cur
        else:
            cur = 0
    return best
`,
  q4: `
def rotate_array(nums: list[int], k: int) -> list[int]:
    n = len(nums)
    if n == 0:
        return []
    k %= n
    if k == 0:
        return list(nums)
    return nums[-k:] + nums[:-k]
`,
  q5: `
def sort_012(nums: list[int]) -> list[int]:
    arr = list(nums)
    low, mid, high = 0, 0, len(arr) - 1
    while mid <= high:
        if arr[mid] == 0:
            arr[low], arr[mid] = arr[mid], arr[low]
            low += 1
            mid += 1
        elif arr[mid] == 1:
            mid += 1
        else:
            arr[mid], arr[high] = arr[high], arr[mid]
            high -= 1
    return arr
`,
};

test('exactly five questions exist with exact typed signatures, 3 visible and 25 total cases each (125 total)', () => {
  assert.equal(QUESTIONS.length, 5);
  let totalCases = 0;

  for (const q of QUESTIONS) {
    assert.equal(q.functionSignature, EXPECTED_SIGNATURES[q.questionId]);
    assert.equal(q.sampleTestCases.length, 3);
    assert.equal(q.submissionTestCases.length, 25);

    // First 3 submission cases must match the 3 visible sample cases
    for (let i = 0; i < 3; i += 1) {
      assert.deepEqual(q.submissionTestCases[i].args, q.sampleTestCases[i].args);
      assert.deepEqual(
        q.submissionTestCases[i].expected,
        q.sampleTestCases[i].expected
      );
    }

    totalCases += q.submissionTestCases.length;
  }

  assert.equal(totalCases, 125);
});

test('all 125 test cases pass Python reference solutions', (t) => {
  let pythonBin = 'python';
  try {
    execFileSync(pythonBin, ['--version'], { stdio: 'ignore' });
  } catch {
    try {
      pythonBin = 'python3';
      execFileSync(pythonBin, ['--version'], { stdio: 'ignore' });
    } catch {
      t.skip('Local Python binary not installed; skipping Python reference test');
      return;
    }
  }

  for (const q of QUESTIONS) {
    const solution = REFERENCE_SOLUTIONS[q.questionId];
    const script = `
import json
${solution}
cases = json.loads(${JSON.stringify(JSON.stringify(q.submissionTestCases))})
for idx, tc in enumerate(cases):
    actual = ${q.functionName}(*tc["args"])
    expected = tc["expected"]
    assert type(actual) is type(expected), f"Type mismatch on ${q.questionId} case {idx + 1}: {type(actual)} vs {type(expected)}"
    assert actual == expected, f"${q.questionId} case {idx + 1} failed: expected {expected!r}, got {actual!r}"
`;
    execFileSync(pythonBin, ['-c', script], { stdio: 'pipe' });
  }
});
