const MAX_CONSOLE_TOTAL_CHARS = 50000;

function collectConsoleEntries(caseResults = []) {
  const entries = [];
  let hasRuntimeError = false;
  let seenSyntaxError = null;
  let totalChars = 0;

  for (const r of caseResults) {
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
        caseIndex: r.index ?? null,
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
      caseIndex: r.index ?? null,
      stdout: clippedStdout,
      stderr,
      error: isRuntimeErr ? r.error : '',
      errorType: isRuntimeErr ? r.errorType : null,
    });
  }

  return { entries, hasRuntimeError };
}

function buildPlainText(entries) {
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
  return plainParts.join('\n\n');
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

  const { entries, hasRuntimeError } = collectConsoleEntries(runResult.results);

  return {
    status: hasRuntimeError ? 'error' : 'success',
    mode: 'run',
    entries,
    hasOutput: entries.length > 0,
    plainText: buildPlainText(entries),
    timestamp: Date.now(),
  };
}

/**
 * Builds console state from a Submit execution, displaying visible-case print()
 * output and runtime errors without ever exposing hidden test case inputs,
 * expected values, or hidden-case stdout/stderr.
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

  const visibleCases = Array.isArray(submitResult.visibleCaseOutputs)
    ? submitResult.visibleCaseOutputs
    : [];

  const { entries, hasRuntimeError } = collectConsoleEntries(visibleCases);
  let finalHasRuntimeError = hasRuntimeError;

  const detail = submitResult.failureDetail;
  if (detail) {
    const isRuntimeErr =
      Boolean(detail.errorType) &&
      detail.errorType !== 'WrongAnswer' &&
      Boolean(detail.error);

    if (isRuntimeErr) {
      finalHasRuntimeError = true;
    }

    // If visibleCaseOutputs wasn't populated (e.g. legacy mock) and failure is visible,
    // or if a hidden case failed with a runtime/timeout error, include safe error only.
    const alreadyCapturedVisible =
      !detail.isHidden &&
      visibleCases.some((c) => c.index === detail.index);

    if (!alreadyCapturedVisible) {
      const stdout =
        !detail.isHidden && typeof detail.stdout === 'string'
          ? detail.stdout.slice(0, MAX_CONSOLE_TOTAL_CHARS)
          : '';
      const stderr =
        !detail.isHidden && typeof detail.stderr === 'string'
          ? detail.stderr.slice(0, MAX_CONSOLE_TOTAL_CHARS)
          : '';
      const error = isRuntimeErr ? detail.error : '';

      if (stdout || stderr || error) {
        entries.push({
          caseIndex: detail.isHidden ? null : detail.index,
          isHidden: Boolean(detail.isHidden),
          stdout,
          stderr,
          error,
          errorType: isRuntimeErr ? detail.errorType : null,
        });
      }
    }
  }

  return {
    status: finalHasRuntimeError ? 'error' : 'success',
    mode: 'submit',
    entries,
    hasOutput: entries.length > 0,
    plainText: buildPlainText(entries),
    timestamp: Date.now(),
  };
}
