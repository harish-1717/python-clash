import React, { useMemo, useRef, useEffect, useState, useCallback } from 'react';
import * as monaco from 'monaco-editor';
import Editor, { loader } from '@monaco-editor/react';
import editorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import {
  Lock,
  RotateCcw,
  Sparkles,
  Play,
  Send,
  Loader2,
  Code2,
} from 'lucide-react';
import { registerPythonCompletions } from '../utils/pythonCompletions';

// Configure Monaco to run 100% locally via Vite worker without CDN requests
if (typeof self !== 'undefined' && !self.MonacoEnvironment) {
  self.MonacoEnvironment = {
    getWorker() {
      return new editorWorker();
    },
  };
}
loader.config({ monaco });

let pythonTokenizerRegistered = false;

function registerEnhancedPythonTokenizer(monacoInstance) {
  if (pythonTokenizerRegistered) return;
  pythonTokenizerRegistered = true;

  monacoInstance.languages.setMonarchTokensProvider('python', {
    defaultToken: '',
    tokenPostfix: '.python',

    keywords: [
      'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await',
      'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except',
      'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is',
      'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try',
      'while', 'with', 'yield',
    ],

    builtins: [
      'abs', 'all', 'any', 'bin', 'bool', 'chr', 'dict', 'divmod',
      'enumerate', 'filter', 'float', 'frozenset', 'getattr', 'hasattr',
      'hash', 'hex', 'id', 'int', 'isinstance', 'issubclass', 'iter', 'len',
      'list', 'map', 'max', 'min', 'next', 'object', 'oct', 'ord', 'pow',
      'print', 'range', 'repr', 'reversed', 'round', 'set', 'slice',
      'sorted', 'str', 'sum', 'super', 'tuple', 'type', 'zip',
    ],

    brackets: [
      { open: '{', close: '}', token: 'delimiter.curly' },
      { open: '[', close: ']', token: 'delimiter.bracket' },
      { open: '(', close: ')', token: 'delimiter.parenthesis' },
    ],

    tokenizer: {
      root: [
        { include: '@whitespace' },
        { include: '@numbers' },
        { include: '@strings' },

        // Highlight `def func_name(` and `class ClassName` distinctly
        [/(def)(\s+)([a-zA-Z_]\w*)/, ['keyword', 'white', 'entity.name.function']],
        [/(class)(\s+)([a-zA-Z_]\w*)/, ['keyword', 'white', 'entity.name.class']],

        // Decorators
        [/@[a-zA-Z_]\w*/, 'tag'],

        // Function calls: foo(
        [/[a-zA-Z_]\w*(?=\s*\()/, {
          cases: {
            '@keywords': 'keyword',
            '@builtins': 'support.function.builtin',
            '@default': 'support.function',
          },
        }],

        // Constants / Capitalized types (e.g. Counter, ValueError, MAX_N)
        [/[A-Z][A-Z0-9_]*\b/, 'constant'],
        [/[A-Z][a-zA-Z0-9_]*\b/, 'type.identifier'],

        // Identifiers, keywords, builtins, self
        [/[a-zA-Z_]\w*/, {
          cases: {
            'self': 'variable.language',
            '@keywords': 'keyword',
            '@builtins': 'support.function.builtin',
            '@default': 'identifier',
          },
        }],

        [/[,:;]/, 'delimiter'],
        [/[{}()\[\]]/, '@brackets'],
        [/[+\-*/%&|^~<>!=@]+/, 'operator'],
      ],

      whitespace: [
        [/\s+/, 'white'],
        [/(^#.*$)/, 'comment'],
        [/#.*$/, 'comment'],
      ],

      numbers: [
        [/-?0x([abcdef]|[ABCDEF]|\d)+[lL]?/, 'number.hex'],
        [/-?(\d*\.)?\d+([eE][+\-]?\d+)?[jJ]?/, 'number'],
      ],

      strings: [
        [/[fFrRbBuU]?"""/, 'string', '@tripleDoubleString'],
        [/[fFrRbBuU]?'''/, 'string', '@tripleSingleString'],
        [/[fFrRbBuU]?"([^"\\]|\\.)*$/, 'string.invalid'],
        [/[fFrRbBuU]?'([^'\\]|\\.)*$/, 'string.invalid'],
        [/[fFrRbBuU]?"/, 'string', '@doubleString'],
        [/[fFrRbBuU]?'/, 'string', '@singleString'],
      ],

      doubleString: [
        [/[^\\"]+/, 'string'],
        [/\\./, 'string.escape'],
        [/"/, 'string', '@pop'],
      ],

      singleString: [
        [/[^\\']+/, 'string'],
        [/\\./, 'string.escape'],
        [/'/, 'string', '@pop'],
      ],

      tripleDoubleString: [
        [/[^\\"]+/, 'string'],
        [/\\./, 'string.escape'],
        [/"""/, 'string', '@pop'],
        [/"/, 'string'],
      ],

      tripleSingleString: [
        [/[^\\']+/, 'string'],
        [/\\./, 'string.escape'],
        [/'''/, 'string', '@pop'],
        [/'/, 'string'],
      ],
    },
  });
}

function defineDexusTheme(monacoInstance) {
  registerEnhancedPythonTokenizer(monacoInstance);
  registerPythonCompletions(monacoInstance);
  monacoInstance.editor.defineTheme('dexus-black', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: '', foreground: 'E6EDF3', background: '090C10' },
      { token: 'comment', foreground: '8B949E', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'FF7B72' },
      { token: 'entity.name.function', foreground: 'D2A8FF', fontStyle: 'bold' },
      { token: 'entity.name.class', foreground: 'FFA657', fontStyle: 'bold' },
      { token: 'support.function', foreground: '79C0FF' },
      { token: 'support.function.builtin', foreground: '56D4DD' },
      { token: 'variable.language', foreground: 'FFA657', fontStyle: 'italic' },
      { token: 'constant', foreground: '79C0FF' },
      { token: 'type.identifier', foreground: 'FFA657' },
      { token: 'identifier', foreground: 'E6EDF3' },
      { token: 'string', foreground: '35C98B' },
      { token: 'string.escape', foreground: '7EE787' },
      { token: 'number', foreground: 'FFB703' },
      { token: 'number.hex', foreground: 'FFB703' },
      { token: 'operator', foreground: '79C0FF' },
      { token: 'delimiter', foreground: '9CA3AF' },
      { token: 'delimiter.parenthesis', foreground: 'FFB703' },
      { token: 'delimiter.bracket', foreground: 'D2A8FF' },
      { token: 'delimiter.curly', foreground: 'D2A8FF' },
      { token: 'tag', foreground: 'D2A8FF' },
    ],
    colors: {
      'editor.background': '#090C10',
      'editor.foreground': '#F8F9FA',
      'editorGutter.background': '#090C10',
      'editor.lineHighlightBackground': '#ffffff08',
      'editor.selectionBackground': '#FB923C26',
      'editorCursor.foreground': '#FB923C',
      'editorIndentGuide.background1': '#ffffff12',
      'editorIndentGuide.activeBackground1': '#FB923C55',
      'editorLineNumber.foreground': '#6E7681',
      'editorLineNumber.activeForeground': '#F8F9FA',
    },
  });
}

export function ensureProtectedSignature(code, functionSignature, starterBody) {
  const sig = functionSignature.trimEnd();
  if (typeof code !== 'string' || code.trim().length === 0) {
    return `${sig}\n${starterBody}`;
  }
  const lines = code.split('\n');
  if (lines.some((line) => line === sig)) {
    return code;
  }
  // If saved code came from an older question signature, reset cleanly to the new template
  if (lines.some((line) => /^def\s+[a-zA-Z_]\w*\s*\(/.test(line.trim()))) {
    return `${sig}\n${starterBody}`;
  }
  return `${sig}\n${code}`;
}

export function formatPythonSolution(code, functionSignature, starterBody) {
  const safe = ensureProtectedSignature(code, functionSignature, starterBody);
  return safe
    .split('\n')
    .map((line) => line.replace(/\t/g, '    ').replace(/\s+$/g, ''))
    .join('\n');
}

function countSignatureLinesInModel(model, sig) {
  let count = 0;
  const total = model.getLineCount();
  for (let i = 1; i <= total; i += 1) {
    if (model.getLineContent(i) === sig) {
      count += 1;
    }
  }
  return count;
}

function findSignatureLineNumberInModel(model, sig) {
  const total = model.getLineCount();
  for (let i = 1; i <= total; i += 1) {
    if (model.getLineContent(i) === sig) {
      return i;
    }
  }
  return 1;
}

export default function ProtectedPythonEditor({
  question,
  code,
  progress,
  onChange,
  onRun,
  onSubmit,
  isExecuting,
  executionMode,
  submitProgress,
  isLocked,
}) {
  const sig = useMemo(
    () => question.functionSignature.trimEnd(),
    [question.functionSignature]
  );

  const safeCode = useMemo(
    () => ensureProtectedSignature(code, sig, question.starterBody),
    [code, sig, question.starterBody]
  );

  const signatureLineNumber = useMemo(() => {
    const idx = safeCode.split('\n').findIndex((l) => l === sig);
    return idx === -1 ? 1 : idx + 1;
  }, [safeCode, sig]);

  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });

  const editorRef = useRef(null);
  const decorationsRef = useRef(null);
  const lastValidCodeRef = useRef(safeCode);
  const isProgrammaticRef = useRef(false);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onRunRef = useRef(onRun);
  onRunRef.current = onRun;
  const onSubmitRef = useRef(onSubmit);
  onSubmitRef.current = onSubmit;
  const isExecutingRef = useRef(isExecuting);
  isExecutingRef.current = isExecuting;
  const isLockedRef = useRef(isLocked);
  isLockedRef.current = isLocked;
  const sigRef = useRef(sig);
  sigRef.current = sig;

  useEffect(() => {
    lastValidCodeRef.current = safeCode;
  }, [question.questionId]);

  const updateSignatureDecoration = useCallback((editor, signature) => {
    if (!editor || !decorationsRef.current) return;
    const model = editor.getModel();
    if (!model) return;
    const lineNum = findSignatureLineNumberInModel(model, signature);
    decorationsRef.current.set([
      {
        range: new monaco.Range(lineNum, 1, lineNum, 1),
        options: {
          isWholeLine: true,
          className: 'monaco-protected-signature',
          glyphMarginClassName: 'monaco-protected-glyph',
        },
      },
    ]);
  }, []);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const model = editor.getModel();
    if (!model) return;
    if (model.getValue() !== safeCode) {
      isProgrammaticRef.current = true;
      model.setValue(safeCode);
      lastValidCodeRef.current = safeCode;
      updateSignatureDecoration(editor, sig);
      isProgrammaticRef.current = false;
    }
  }, [safeCode, sig, updateSignatureDecoration]);

  const handleBeforeMount = (monacoInstance) => {
    defineDexusTheme(monacoInstance);
  };

  const handleEditorMount = (editor, monacoInstance) => {
    editorRef.current = editor;
    defineDexusTheme(monacoInstance);
    monacoInstance.editor.setTheme('dexus-black');

    decorationsRef.current = editor.createDecorationsCollection([]);
    updateSignatureDecoration(editor, sigRef.current);

    editor.onDidChangeCursorPosition((e) => {
      setCursorPos({
        line: e.position.lineNumber,
        col: e.position.column,
      });
    });

    editor.addCommand(
      monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.Enter,
      () => {
        if (!isExecutingRef.current && !isLockedRef.current) onRunRef.current();
      }
    );

    editor.addCommand(
      monacoInstance.KeyMod.CtrlCmd |
        monacoInstance.KeyMod.Shift |
        monacoInstance.KeyCode.Enter,
      () => {
        if (!isExecutingRef.current && !isLockedRef.current)
          onSubmitRef.current();
      }
    );

    const model = editor.getModel();
    if (model) {
      model.onDidChangeContent(() => {
        if (isProgrammaticRef.current) return;

        const currentSig = sigRef.current;
        const count = countSignatureLinesInModel(model, currentSig);
        if (count !== 1) {
          isProgrammaticRef.current = true;
          editor.trigger('signatureGuard', 'undo', null);
          if (countSignatureLinesInModel(model, currentSig) !== 1) {
            model.setValue(lastValidCodeRef.current);
          }
          isProgrammaticRef.current = false;
          updateSignatureDecoration(editor, currentSig);
          return;
        }

        const nextVal = model.getValue();
        lastValidCodeRef.current = nextVal;
        updateSignatureDecoration(editor, currentSig);
        onChangeRef.current(nextVal);
      });
    }
  };

  const applyProgrammaticCode = (nextCode) => {
    if (isLocked) return;
    const editor = editorRef.current;
    if (editor) {
      const model = editor.getModel();
      if (model) {
        isProgrammaticRef.current = true;
        model.setValue(nextCode);
        lastValidCodeRef.current = nextCode;
        updateSignatureDecoration(editor, sig);
        isProgrammaticRef.current = false;
      }
    }
    onChange(nextCode);
  };

  const handleFormat = () => {
    applyProgrammaticCode(
      formatPythonSolution(safeCode, sig, question.starterBody)
    );
  };

  const handleReset = () => {
    applyProgrammaticCode(`${sig}\n${question.starterBody}`);
  };

  const totalCases = question.submissionTestCases.length;
  const passedCases = progress?.passedTestCases ?? 0;
  const attempts = progress?.totalSubmissionAttempts ?? 0;

  return (
    <div className="flex flex-col h-full bg-[#090C10] border border-white/[0.08] rounded-xl overflow-hidden">
      {/* Compact Dark Toolbar */}
      <div className="h-11 shrink-0 px-3 bg-[#0B0E14] border-b border-white/[0.08] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <Code2 className="w-4 h-4 text-orange-400 shrink-0" />
            <span className="text-xs font-mono font-medium text-[#F8F9FA] truncate">
              solution.py
            </span>
            <span className="text-[11px] text-zinc-400 hidden sm:inline">
              • saved
            </span>
          </div>

          <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded bg-[#050608] border border-white/[0.08] text-[11px] font-mono text-zinc-400">
            Python 3.12
          </span>

          <span
            title="Protected signature can move to any line when adding imports or helpers above"
            className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono text-orange-300/90"
          >
            <Lock className="w-3 h-3" />
            L{signatureLineNumber}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={isLocked}
            onClick={handleFormat}
            title="Format indentation"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-zinc-400 hover:text-white bg-[#050608] hover:bg-white/[0.06] border border-white/10 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-orange-400" />
            <span className="hidden sm:inline">Format</span>
          </button>
          <button
            type="button"
            disabled={isLocked}
            onClick={handleReset}
            title="Reset to starter template"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-zinc-400 hover:text-white bg-[#050608] hover:bg-white/[0.06] border border-white/10 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            disabled={isExecuting || isLocked}
            onClick={onRun}
            title="Run visible sample test cases (Ctrl+Enter)"
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              isExecuting && executionMode === 'run'
                ? 'bg-white/[0.08] border-orange-400/50 text-orange-300'
                : 'bg-[#050608] hover:bg-white/[0.06] border-white/15 text-white'
            }`}
          >
            {isExecuting && executionMode === 'run' ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin text-orange-400" />
                <span>Running</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 text-orange-400 fill-orange-400" />
                <span>Run</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isExecuting || isLocked}
            onClick={onSubmit}
            title="Submit solution against full test suite (Ctrl+Shift+Enter)"
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-md text-xs font-bold text-[#050608] bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500 hover:brightness-105 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            {isExecuting && executionMode === 'submit' ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>
                  {submitProgress
                    ? `${submitProgress.current}/${submitProgress.total}`
                    : 'Judging'}
                </span>
              </>
            ) : (
              <>
                <Send className="w-3 h-3" />
                <span>{isLocked ? 'Locked' : 'Submit'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Monaco Python Editor */}
      <div className="flex-1 min-h-0">
        <Editor
          key={question.questionId}
          height="100%"
          defaultLanguage="python"
          language="python"
          defaultValue={safeCode}
          theme="dexus-black"
          beforeMount={handleBeforeMount}
          onMount={handleEditorMount}
          options={{
            readOnly: Boolean(isLocked),
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 13.5,
            lineHeight: 22,
            tabSize: 4,
            insertSpaces: true,
            detectIndentation: false,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            lineNumbers: 'on',
            glyphMargin: false,
            folding: true,
            renderLineHighlight: 'line',
            cursorBlinking: 'smooth',
            cursorSmoothCaretAnimation: 'on',
            smoothScrolling: true,
            autoClosingBrackets: 'always',
            autoClosingQuotes: 'always',
            matchBrackets: 'always',
            quickSuggestions: { other: true, comments: false, strings: false },
            suggestOnTriggerCharacters: true,
            acceptSuggestionOnEnter: 'on',
            parameterHints: { enabled: true },
            guides: {
              indentation: true,
              bracketPairs: true,
            },
            padding: { top: 12, bottom: 12 },
            overviewRulerBorder: false,
            hideCursorInOverviewRuler: true,
          }}
        />
      </div>

      {/* Reference-style Editor Status Strip */}
      <div className="h-7 shrink-0 px-3 bg-[#0B0E14] border-t border-white/[0.08] flex items-center justify-between text-[11px] font-mono text-zinc-400">
        <span>
          Python 3.12 · Ln {cursorPos.line}, Col {cursorPos.col} · Spaces: 4
        </span>
        <span>
          Attempts {attempts} · Best {passedCases}/{totalCases}
        </span>
      </div>
    </div>
  );
}
