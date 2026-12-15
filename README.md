# DEXUS — PYTHON CLASH

Browser-based Python coding competition platform powered by Firebase Authentication, Cloud Firestore, React, Framer Motion, CodeMirror 6, and Pyodide (Python compiled to WebAssembly).

## Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

## Question & Test Suite Verification

```bash
npm test
```

## Firestore Security Rules

Team-scoped Firestore rules are provided in [firestore.rules](./firestore.rules) to isolate `teams/{teamId}/events/python-clash/progress/{questionId}` and `events/python-clash/submissions/{uid}` per authenticated team UID.

> **Prototype Note:** Because Pyodide runs inside the participant's browser, production competitions requiring tamper-proof grading should pair this UI with an isolated server-side judging sandbox.
