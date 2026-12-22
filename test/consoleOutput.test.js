import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildConsoleStateFromRun,
  buildConsoleStateFromSubmit,
} from '../src/utils/consoleOutput.js';

test('buildConsoleStateFromRun preserves print order, spacing, types, and Unicode', () => {
  const res = buildConsoleStateFromRun({
    results: [
      {
        index: 1,
        passed: true,
        stdout: "Hello\n[1, 2, 3]\n{'a': True, 'b': 3.14}\n✓ Unicode 🚀\n",
        stderr: '',
        errorType: null,
        error: null,
      },
      {
        index: 2,
        passed: true,
        stdout: '  indented line\n',
        stderr: '',
        errorType: null,
        error: null,
      },
    ],
  });

  assert.equal(res.status, 'success');
  assert.equal(res.hasOutput, true);
  assert.equal(res.entries.length, 2);
  assert.match(res.entries[0].stdout, /Hello\n\[1, 2, 3\]/);
  assert.match(res.entries[0].stdout, /✓ Unicode 🚀/);
  assert.equal(res.entries[1].stdout, '  indented line\n');
  assert.match(res.plainText, /\[Case 1\]/);
  assert.match(res.plainText, /\[Case 2\]/);
});

test('buildConsoleStateFromRun handles programs with no print statements and WrongAnswer cleanly', () => {
  const res = buildConsoleStateFromRun({
    results: [
      {
        index: 1,
        passed: false,
        stdout: '',
        stderr: '',
        errorType: 'WrongAnswer',
        error: 'Output does not match expected result.',
      },
    ],
  });

  assert.equal(res.status, 'success');
  assert.equal(res.hasOutput, false);
  assert.equal(res.entries.length, 0);
  assert.equal(res.plainText, '');
});

test('buildConsoleStateFromRun deduplicates identical SyntaxError and surfaces runtime errors', () => {
  const syntaxRes = buildConsoleStateFromRun({
    results: [
      {
        index: 1,
        passed: false,
        stdout: '',
        stderr: '',
        errorType: 'SyntaxError',
        error: 'SyntaxError on line 2: invalid syntax',
      },
      {
        index: 2,
        passed: false,
        stdout: '',
        stderr: '',
        errorType: 'SyntaxError',
        error: 'SyntaxError on line 2: invalid syntax',
      },
    ],
  });

  assert.equal(syntaxRes.status, 'error');
  assert.equal(syntaxRes.entries.length, 1);
  assert.equal(syntaxRes.entries[0].error, 'SyntaxError on line 2: invalid syntax');

  const runtimeRes = buildConsoleStateFromRun({
    results: [
      {
        index: 1,
        passed: false,
        stdout: 'before crash\n',
        stderr: '',
        errorType: 'ZeroDivisionError',
        error: 'ZeroDivisionError: division by zero',
      },
    ],
  });

  assert.equal(runtimeRes.status, 'error');
  assert.equal(runtimeRes.entries[0].stdout, 'before crash\n');
  assert.equal(runtimeRes.entries[0].error, 'ZeroDivisionError: division by zero');
});

test('buildConsoleStateFromSubmit includes stdout for all executed cases including 4-25', () => {
  const hiddenFail = buildConsoleStateFromSubmit({
    accepted: false,
    status: 'RUNTIME ERROR',
    caseOutputs: [
      { index: 1, stdout: 'case 1 out\n', stderr: '', errorType: null, error: null },
      { index: 5, stdout: 'case 5 out\n', stderr: '', errorType: 'ZeroDivisionError', error: 'ZeroDivisionError: division by zero' },
    ],
    failureDetail: {
      index: 5,
      isHidden: true,
      stdout: 'case 5 out\n',
      stderr: '',
      errorType: 'ZeroDivisionError',
      error: 'ZeroDivisionError: division by zero',
    },
  });

  assert.equal(hiddenFail.status, 'error');
  assert.equal(hiddenFail.hasOutput, true);
  assert.equal(hiddenFail.entries.length, 2);
  assert.equal(hiddenFail.entries[0].stdout, 'case 1 out\n');
  assert.equal(hiddenFail.entries[1].stdout, 'case 5 out\n');
  assert.equal(hiddenFail.entries[1].error, 'ZeroDivisionError: division by zero');
});

test('buildConsoleStateFromRun truncates excessively large output safely', () => {
  const huge = 'A'.repeat(60000);
  const res = buildConsoleStateFromRun({
    results: [
      {
        index: 1,
        passed: true,
        stdout: huge,
        stderr: '',
        errorType: null,
        error: null,
      },
    ],
  });

  assert.equal(res.hasOutput, true);
  assert.ok(res.entries[0].stdout.length < 51000);
  assert.match(res.entries[0].stdout, /output truncated/);
});

test('buildConsoleStateFromSubmit displays print() output for all 25 cases on ACCEPTED submission', () => {
  const acceptedSubmit = buildConsoleStateFromSubmit({
    accepted: true,
    status: 'ACCEPTED',
    passedTestCases: 25,
    totalTestCases: 25,
    caseOutputs: [
      { index: 1, stdout: 'Hello\n[10, 5]\n', stderr: '', errorType: null, error: null },
      { index: 2, stdout: 'Hello\n[7, 7]\n', stderr: '', errorType: null, error: null },
      { index: 4, stdout: 'Hello\n[42]\n', stderr: '', errorType: null, error: null },
      { index: 25, stdout: 'Hello\ncase 25\n', stderr: '', errorType: null, error: null },
    ],
    failureDetail: null,
  });

  assert.equal(acceptedSubmit.status, 'success');
  assert.equal(acceptedSubmit.mode, 'submit');
  assert.equal(acceptedSubmit.hasOutput, true);
  assert.equal(acceptedSubmit.entries.length, 4);
  assert.match(acceptedSubmit.plainText, /\[Case 1\]\nHello\n\[10, 5\]/);
  assert.match(acceptedSubmit.plainText, /\[Case 4\]\nHello\n\[42\]/);
  assert.match(acceptedSubmit.plainText, /\[Case 25\]\nHello\ncase 25/);
});
