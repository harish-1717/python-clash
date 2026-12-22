/**
 * Singleton Pyodide Runner Manager
 * - Lazily initializes the Pyodide Web Worker once and reuses it across question switches.
 * - Enforces an execution timeout (terminates hung workers on infinite loops and respawns cleanly).
 * - Prevents stale execution results from affecting newer runs or different questions.
 */

const EXECUTION_TIMEOUT_MS = 3500;

class PythonRunnerManager {
  constructor() {
    this.worker = null;
    this.stage = 'idle'; // idle | initializing | loading-env | preparing-engine | ready | error
    this.stageListeners = new Set();
    this.pendingRequests = new Map();
    this.initPromise = null;
    this.activeRunToken = 0;
    this.requestCounter = 0;
  }

  subscribeStage(listener) {
    this.stageListeners.add(listener);
    listener(this.stage);
    return () => this.stageListeners.delete(listener);
  }

  setStage(nextStage) {
    this.stage = nextStage;
    for (const listener of this.stageListeners) {
      listener(nextStage);
    }
  }

  createWorker() {
    if (this.worker) {
      return this.worker;
    }

    const worker = new Worker(
      new URL('./pyodide.worker.js', import.meta.url),
      { type: 'module' }
    );

    worker.onmessage = (event) => {
      const { id, type, stage, result, error } = event.data || {};
      if (type === 'stage' && stage) {
        this.setStage(stage);
        return;
      }

      if (id && this.pendingRequests.has(id)) {
        const pending = this.pendingRequests.get(id);
        this.pendingRequests.delete(id);
        clearTimeout(pending.timer);
        if (type === 'error') {
          pending.reject(new Error(error || 'Python execution worker error'));
        } else {
          pending.resolve(result);
        }
      }
    };

    worker.onerror = (err) => {
      for (const [id, pending] of this.pendingRequests.entries()) {
        clearTimeout(pending.timer);
        pending.reject(new Error(err?.message || 'Worker crashed during execution.'));
        this.pendingRequests.delete(id);
      }
      this.terminateWorker();
      this.setStage('error');
    };

    this.worker = worker;
    return worker;
  }

  terminateWorker() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.initPromise = null;
  }

  async init() {
    if (this.stage === 'ready' && this.worker) {
      return;
    }
    if (this.initPromise) {
      return this.initPromise;
    }

    this.createWorker();
    this.setStage('initializing');

    this.initPromise = new Promise((resolve, reject) => {
      const id = ++this.requestCounter;
      const timer = setTimeout(() => {
        this.pendingRequests.delete(id);
        this.terminateWorker();
        this.setStage('error');
        reject(new Error('Timed out while initializing Python runtime.'));
      }, 60000);

      this.pendingRequests.set(id, {
        resolve: () => resolve(),
        reject,
        timer,
      });

      this.worker.postMessage({ id, type: 'init' });
    });

    try {
      await this.initPromise;
    } catch (err) {
      this.initPromise = null;
      throw err;
    }
  }

  async executeSingleCase({ code, functionName, args, expected, comparisonMode = 'exact' }) {
    await this.init();

    return new Promise((resolve) => {
      const id = ++this.requestCounter;
      const timer = setTimeout(() => {
        this.pendingRequests.delete(id);
        // Terminate hung worker (e.g., infinite loop) and respawn cleanly
        this.terminateWorker();
        this.init().catch(() => {});
        resolve({
          passed: false,
          errorType: 'TimeLimitExceeded',
          error: `Execution timed out after ${EXECUTION_TIMEOUT_MS}ms (possible infinite loop or excessive recursion).`,
          expectedDisplay: JSON.stringify(expected),
          actualDisplay: 'Time Limit Exceeded',
          stdout: '',
          stderr: '',
          executionTimeMs: EXECUTION_TIMEOUT_MS,
        });
      }, EXECUTION_TIMEOUT_MS);

      this.pendingRequests.set(id, {
        resolve,
        reject: (err) =>
          resolve({
            passed: false,
            errorType: 'RuntimeError',
            error: err?.message || 'Execution failed.',
            expectedDisplay: JSON.stringify(expected),
            actualDisplay: 'Runtime Error',
            stdout: '',
            stderr: '',
            executionTimeMs: 0,
          }),
        timer,
      });

      this.worker.postMessage({
        id,
        type: 'execute-case',
        payload: { code, functionName, args, expected, comparisonMode },
      });
    });
  }

  /**
   * Executes visible sample test cases for RUN.
   */
  async runSampleTests({ question, code }) {
    const runToken = ++this.activeRunToken;
    const results = [];

    for (let i = 0; i < question.sampleTestCases.length; i += 1) {
      const tc = question.sampleTestCases[i];
      const caseResult = await this.executeSingleCase({
        code,
        functionName: question.functionName,
        args: tc.args,
        expected: tc.expected,
        comparisonMode: question.comparisonMode || 'exact',
      });

      if (runToken !== this.activeRunToken) {
        return { stale: true, results: [] };
      }

      results.push({
        index: i + 1,
        input: tc.input,
        ...caseResult,
      });
    }

    return {
      stale: false,
      results,
      passedCount: results.filter((r) => r.passed).length,
      totalCount: results.length,
    };
  }

  /**
   * Executes full submission test suite sequentially for SUBMIT.
   * Stops immediately on the first failing test case.
   */
  async runSubmissionTests({ question, code, onProgress }) {
    const runToken = ++this.activeRunToken;
    const total = question.submissionTestCases.length;
    let passedCount = 0;
    const visibleCaseOutputs = [];

    for (let i = 0; i < total; i += 1) {
      if (onProgress) {
        onProgress({ current: i + 1, total });
      }

      const tc = question.submissionTestCases[i];
      const caseResult = await this.executeSingleCase({
        code,
        functionName: question.functionName,
        args: tc.args,
        expected: tc.expected,
        comparisonMode: question.comparisonMode || 'exact',
      });

      if (runToken !== this.activeRunToken) {
        return { stale: true };
      }

      const isHidden = i >= 3;
      if (!isHidden) {
        visibleCaseOutputs.push({
          index: i + 1,
          stdout: caseResult.stdout || '',
          stderr: caseResult.stderr || '',
          errorType: caseResult.errorType || null,
          error: caseResult.error || null,
        });
      }

      if (!caseResult.passed) {
        const isSyntaxOrRuntime =
          caseResult.errorType && caseResult.errorType !== 'WrongAnswer';

        return {
          stale: false,
          accepted: false,
          status: isSyntaxOrRuntime ? 'RUNTIME ERROR' : 'WRONG ANSWER',
          passedTestCases: passedCount,
          totalTestCases: total,
          failedCaseNumber: i + 1,
          visibleCaseOutputs,
          failureDetail: {
            index: i + 1,
            isHidden,
            inputDisplay: tc.input || tc.args.map((a) => JSON.stringify(a)).join(', '),
            ...caseResult,
          },
        };
      }

      passedCount += 1;
    }

    return {
      stale: false,
      accepted: true,
      status: 'ACCEPTED',
      passedTestCases: total,
      totalTestCases: total,
      failedCaseNumber: null,
      visibleCaseOutputs,
      failureDetail: null,
    };
  }
}

export const pythonRunner = new PythonRunnerManager();
