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

test('buildConsoleStateFromSubmit never exposes hidden test case stdout', () => {
  const hiddenFail = buildConsoleStateFromSubmit({
    accepted: false,
    status: 'RUNTIME ERROR',
    failureDetail: {
      index: 5,
      isHidden: true,
      stdout: 'SECRET_HIDDEN_INPUT=[999, 1000]',
      stderr: 'secret stderr',
      errorType: 'ZeroDivisionError',
      error: 'ZeroDivisionError: division by zero',
    },
  });

  assert.equal(hiddenFail.status, 'error');
  assert.equal(hiddenFail.hasOutput, true);
  assert.equal(hiddenFail.entries[0].stdout, '');
  assert.equal(hiddenFail.entries[0].stderr, '');
  assert.equal(hiddenFail.entries[0].error, 'ZeroDivisionError: division by zero');
  assert.equal(hiddenFail.plainText.includes('SECRET_HIDDEN_INPUT'), false);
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
