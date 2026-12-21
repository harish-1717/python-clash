const MAX_CONSOLE_TOTAL_CHARS = 50000;

function truncateConsoleText(text) {
  if (!text) return '';
  if (text.length <= MAX_CONSOLE_TOTAL_CHARS) return text;
  const omitted = text.length - MAX_CONSOLE_TOTAL_CHARS;
  return `${text.slice(0, MAX_CONSOLE_TOTAL_CHARS)}\n... [console output truncated: ${omitted} characters omitted]`;
}

/**
 * Builds structured console output from visible sample test-case runs.
 * Keeps stdout/stderr/runtime errors completely separate from test-case comparison.
 */
export function buildConsoleStateFromRun(runResult) {
  if (!runResult || !Array.isArray(runResult.results)) {
    return {
      status: 'idle',
      mode: 'run',
      entries: [],
      hasOutput: false,
      plainText: '',
      timestamp: Date.now(),
    };
  }

  const entries = [];
  let hasRuntimeError = false;
  let seenSyntaxError = null;
  let totalChars = 0;

  for (const r of runResult.results) {
    const stdout = typeof r.stdout === 'string' ? r.stdout : '';
    const stderr = typeof r.stderr === 'string' ? r.stderr : '';
    const isRuntimeErr =
      Boolean(r.errorType) && r.errorType !== 'WrongAnswer' && Boolean(r.error);

    if (isRuntimeErr) {
      hasRuntimeError = true;
    }

    // SyntaxError is identical across every case; show it once cleanly
    if (r.errorType === 'SyntaxError') {
      if (seenSyntaxError === r.error) {
        continue;
      }
      seenSyntaxError = r.error;
    }

    if (!stdout && !stderr && !isRuntimeErr) {
      continue;
    }

    const remainingBudget = Math.max(0, MAX_CONSOLE_TOTAL_CHARS - totalChars);
    if (remainingBudget === 0) {
      entries.push({
        caseIndex: r.index,
        stdout: '',
        stderr: '',
        error: '... [additional case output truncated]',
        errorType: 'Truncated',
      });
      break;
    }

    const clippedStdout =
      stdout.length > remainingBudget
        ? `${stdout.slice(0, remainingBudget)}\n... [console output truncated: ${stdout.length - remainingBudget} characters omitted]`
        : stdout;
    totalChars += clippedStdout.length;

    entries.push({
      caseIndex: r.index,
      stdout: clippedStdout,
      stderr,
      error: isRuntimeErr ? r.error : '',
      errorType: isRuntimeErr ? r.errorType : null,
    });
  }

  const plainParts = [];
  for (const entry of entries) {
    const header =
      entries.length > 1 && entry.caseIndex ? `[Case ${entry.caseIndex}]\n` : '';
    const body = [entry.stdout, entry.stderr, entry.error]
      .filter(Boolean)
      .join('\n');
    if (body) {
      plainParts.push(`${header}${body}`);
    }
  }

  return {
    status: hasRuntimeError ? 'error' : 'success',
    mode: 'run',
    entries,
    hasOutput: entries.length > 0,
    plainText: plainParts.join('\n\n'),
    timestamp: Date.now(),
  };
}

/**
 * Builds console state from a Submit execution without ever exposing
 * hidden test case inputs, expected values, or hidden-case stdout.
 */
export function buildConsoleStateFromSubmit(submitResult) {
  if (!submitResult) {
    return {
      status: 'idle',
      mode: 'submit',
      entries: [],
      hasOutput: false,
      plainText: '',
      timestamp: Date.now(),
    };
  }

  const detail = submitResult.failureDetail;
  if (!detail) {
    return {
      status: submitResult.accepted ? 'success' : 'error',
      mode: 'submit',
      entries: [],
      hasOutput: false,
      plainText: '',
      timestamp: Date.now(),
    };
  }

  const isRuntimeErr =
    Boolean(detail.errorType) &&
    detail.errorType !== 'WrongAnswer' &&
    Boolean(detail.error);

  // Never expose stdout from hidden test cases (i >= 3)
  const stdout =
    !detail.isHidden && typeof detail.stdout === 'string'
      ? truncateConsoleText(detail.stdout)
      : '';
  const stderr =
    !detail.isHidden && typeof detail.stderr === 'string'
      ? truncateConsoleText(detail.stderr)
      : '';
  const error = isRuntimeErr ? detail.error : '';

  const entries =
    stdout || stderr || error
      ? [
          {
            caseIndex: detail.isHidden ? null : detail.index,
            isHidden: Boolean(detail.isHidden),
            stdout,
            stderr,
            error,
            errorType: isRuntimeErr ? detail.errorType : null,
          },
        ]
      : [];

  const plainText = [stdout, stderr, error].filter(Boolean).join('\n');

  return {
    status: isRuntimeErr ? 'error' : 'success',
    mode: 'submit',
    entries,
    hasOutput: entries.length > 0,
    plainText,
    timestamp: Date.now(),
  };
}
