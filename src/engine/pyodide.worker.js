/* eslint-disable no-restricted-globals */
/**
 * Pyodide Web Worker for Python Clash
 * Runs Python inside an isolated Web Worker so infinite loops can be safely
 * terminated via timeout without freezing the main UI thread.
 */

const PYODIDE_VERSION = '0.26.4';
const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

let pyodide = null;
let initPromise = null;

const HARNESS_PYTHON = `
import ast
import builtins
import io
import json
import math
import sys
import time
import traceback

def _blocked_input(*args, **kwargs):
    raise RuntimeError("input() is disabled. Read parameters from the function arguments instead.")

def _deep_equal(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return type(a) is type(b) and a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return math.isclose(float(a), float(b), rel_tol=1e-6, abs_tol=1e-9)
    if type(a) is not type(b):
        if isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)):
            return len(a) == len(b) and all(_deep_equal(x, y) for x, y in zip(a, b))
        return False
    if isinstance(a, list):
        return len(a) == len(b) and all(_deep_equal(x, y) for x, y in zip(a, b))
    if isinstance(a, dict):
        if a.keys() != b.keys():
            return False
        return all(_deep_equal(a[k], b[k]) for k in a)
    return a == b

def _safe_repr(val):
    if val is None:
        return "None (missing return value)"
    try:
        return json.dumps(val)
    except Exception:
        return repr(val)

MAX_STREAM_CHARS = 25000

def _truncate_stream(text):
    if not text:
        return ""
    if len(text) <= MAX_STREAM_CHARS:
        return text
    omitted = len(text) - MAX_STREAM_CHARS
    return f"{text[:MAX_STREAM_CHARS]}\\n... [output truncated: {omitted} characters omitted]"

def _compare_result(actual, expected, comparison_mode="exact"):
    if comparison_mode == "unordered_pair":
        if not isinstance(actual, (list, tuple)) or len(actual) != 2:
            return False
        if any(isinstance(x, bool) or not isinstance(x, int) for x in actual):
            return False
        if actual[0] == actual[1]:
            return False
        return sorted(actual) == sorted(expected)
    return _deep_equal(actual, expected)

def _execute_user_testcase(code_str, fn_name, args_json, expected_json, comparison_mode="exact"):
    args = json.loads(args_json)
    expected = json.loads(expected_json)

    try:
        ast.parse(code_str)
    except SyntaxError as exc:
        return json.dumps({
            "passed": False,
            "errorType": "SyntaxError",
            "error": f"SyntaxError on line {exc.lineno}: {exc.msg}",
            "expectedDisplay": _safe_repr(expected),
            "actualDisplay": "Syntax Error",
            "stdout": "",
            "stderr": "",
            "executionTimeMs": 0
        })

    namespace = {
        "__builtins__": builtins.__dict__.copy(),
    }
    namespace["__builtins__"]["input"] = _blocked_input

    stdout_buf = io.StringIO()
    stderr_buf = io.StringIO()
    old_stdout = sys.stdout
    old_stderr = sys.stderr
    sys.stdout = stdout_buf
    sys.stderr = stderr_buf

    try:
        exec(compile(code_str, "<solution>", "exec"), namespace)
        fn = namespace.get(fn_name)
        if not callable(fn):
            return json.dumps({
                "passed": False,
                "errorType": "RuntimeError",
                "error": f"Required function '{fn_name}' is not defined. Keep the protected function signature intact.",
                "expectedDisplay": _safe_repr(expected),
                "actualDisplay": "Function Missing",
                "stdout": _truncate_stream(stdout_buf.getvalue()),
                "stderr": _truncate_stream(stderr_buf.getvalue()),
                "executionTimeMs": 0
            })

        start_ns = time.perf_counter()
        actual = fn(*args)
        elapsed_ms = round((time.perf_counter() - start_ns) * 1000, 2)

        if actual is None and expected is not None:
            return json.dumps({
                "passed": False,
                "errorType": "WrongAnswer",
                "error": "Function returned None. Did you forget a return statement?",
                "expectedDisplay": _safe_repr(expected),
                "actualDisplay": "None (missing return value)",
                "stdout": _truncate_stream(stdout_buf.getvalue()),
                "stderr": _truncate_stream(stderr_buf.getvalue()),
                "executionTimeMs": elapsed_ms
            })

        passed = _compare_result(actual, expected, comparison_mode)
        return json.dumps({
            "passed": bool(passed),
            "errorType": None if passed else "WrongAnswer",
            "error": None if passed else "Output does not match expected result.",
            "expectedDisplay": _safe_repr(expected),
            "actualDisplay": _safe_repr(actual),
            "stdout": _truncate_stream(stdout_buf.getvalue()),
            "stderr": _truncate_stream(stderr_buf.getvalue()),
            "executionTimeMs": elapsed_ms
        })
    except Exception as exc:
        tb_lines = traceback.format_exception(type(exc), exc, exc.__traceback__)
        filtered = [line for line in tb_lines if "<solution>" in line or line == tb_lines[-1]]
        err_msg = "".join(filtered).strip() or f"{type(exc).__name__}: {exc}"
        return json.dumps({
            "passed": False,
            "errorType": type(exc).__name__,
            "error": err_msg,
            "expectedDisplay": _safe_repr(expected),
            "actualDisplay": f"{type(exc).__name__}",
            "stdout": _truncate_stream(stdout_buf.getvalue()),
            "stderr": _truncate_stream(stderr_buf.getvalue()),
            "executionTimeMs": 0
        })
    finally:
        sys.stdout = old_stdout
        sys.stderr = old_stderr
`;

async function ensurePyodideLoaded() {
  if (pyodide) return pyodide;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    self.postMessage({ type: 'stage', stage: 'initializing' });
    const pyodideModule = await import(`${PYODIDE_INDEX_URL}pyodide.mjs`);

    self.postMessage({ type: 'stage', stage: 'loading-env' });
    const instance = await pyodideModule.loadPyodide({
      indexURL: PYODIDE_INDEX_URL,
    });

    self.postMessage({ type: 'stage', stage: 'preparing-engine' });
    await instance.runPythonAsync(HARNESS_PYTHON);

    pyodide = instance;
    self.postMessage({ type: 'stage', stage: 'ready' });
    return pyodide;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

self.onmessage = async (event) => {
  const { id, type, payload } = event.data || {};

  try {
    if (type === 'init') {
      await ensurePyodideLoaded();
      self.postMessage({ id, type: 'init-complete' });
      return;
    }

    if (type === 'execute-case') {
      const instance = await ensurePyodideLoaded();
      const { code, functionName, args, expected, comparisonMode = 'exact' } = payload;

      instance.globals.set('_dexus_code', code);
      instance.globals.set('_dexus_fn', functionName);
      instance.globals.set('_dexus_args', JSON.stringify(args));
      instance.globals.set('_dexus_expected', JSON.stringify(expected));
      instance.globals.set('_dexus_cmp_mode', comparisonMode);

      const rawResult = await instance.runPythonAsync(
        '_execute_user_testcase(_dexus_code, _dexus_fn, _dexus_args, _dexus_expected, _dexus_cmp_mode)'
      );
      const parsed = JSON.parse(rawResult);
      self.postMessage({ id, type: 'case-result', result: parsed });
    }
  } catch (err) {
    self.postMessage({
      id,
      type: 'error',
      error: err?.message || String(err),
    });
  }
};
