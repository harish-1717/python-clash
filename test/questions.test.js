import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { QUESTIONS } from '../src/data/questions.js';

const EXPECTED_SIGNATURES = {
  q1: 'def second_largest(nums: list[int]) -> int:',
  q2: 'def move_zeroes(nums: list[int]) -> list[int]:',
  q3: 'def is_palindrome(num: int) -> bool:',
  q4: 'def sum_n(n: int) -> int:',
  q5: 'def two_sum(nums: list[int], target: int) -> list[int]:',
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
def is_palindrome(num: int) -> bool:
    if num < 0:
        return False
    s = str(num)
    return s == s[::-1]
`,
  q4: `
def sum_n(n: int) -> int:
    return n * (n + 1) // 2
`,
  q5: `
def two_sum(nums: list[int], target: int) -> list[int]:
    seen = {}
    for i, val in enumerate(nums):
        need = target - val
        if need in seen:
            return [seen[need], i]
        seen[val] = i
    raise ValueError("No valid pair found")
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

test('all 125 test cases pass Python reference solutions and Two Sum cases have unique valid pairs', (t) => {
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
    if "${q.comparisonMode}" == "unordered_pair":
        nums, target = tc["args"]
        pairs = []
        for i in range(len(nums)):
            for j in range(i + 1, len(nums)):
                if nums[i] + nums[j] == target:
                    pairs.append([i, j])
        assert len(pairs) == 1, f"Two Sum case {idx + 1} has {len(pairs)} pairs instead of 1"
        assert sorted(actual) == sorted(expected), f"Two Sum case {idx + 1}: {actual} != {expected}"
    else:
        assert type(actual) is type(expected), f"Type mismatch on ${q.questionId} case {idx + 1}: {type(actual)} vs {type(expected)}"
        assert actual == expected, f"${q.questionId} case {idx + 1} failed: expected {expected!r}, got {actual!r}"
`;
    execFileSync(pythonBin, ['-c', script], { stdio: 'pipe' });
  }
});
