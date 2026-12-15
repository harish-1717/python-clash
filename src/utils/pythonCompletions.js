/**
 * Client-side Python IntelliSense completion definitions for Monaco Editor.
 * Provides dot-triggered method suggestions (list, str, dict, set, stdlib modules)
 * as well as built-in functions and keywords.
 */

const MODULE_METHODS = {
  math: [
    ['sqrt', 'sqrt(${1:x})', 'Return the square root of x'],
    ['ceil', 'ceil(${1:x})', 'Return the ceiling of x as an int'],
    ['floor', 'floor(${1:x})', 'Return the floor of x as an int'],
    ['gcd', 'gcd(${1:a}, ${2:b})', 'Greatest common divisor of a and b'],
    ['lcm', 'lcm(${1:a}, ${2:b})', 'Least common multiple of a and b'],
    ['pow', 'pow(${1:x}, ${2:y})', 'Return x**y as a float'],
    ['fabs', 'fabs(${1:x})', 'Absolute value as float'],
    ['factorial', 'factorial(${1:n})', 'Return n!'],
    ['comb', 'comb(${1:n}, ${2:k})', 'Number of ways to choose k items from n'],
    ['perm', 'perm(${1:n}, ${2:k})', 'Number of ways to arrange k items from n'],
    ['log', 'log(${1:x})', 'Natural logarithm of x'],
    ['log2', 'log2(${1:x})', 'Base-2 logarithm of x'],
    ['log10', 'log10(${1:x})', 'Base-10 logarithm of x'],
    ['inf', 'inf', 'Floating-point positive infinity'],
    ['pi', 'pi', 'Mathematical constant pi'],
    ['e', 'e', 'Mathematical constant e'],
  ],
  collections: [
    ['Counter', 'Counter(${1:iterable})', 'Dict subclass for counting hashable objects'],
    ['defaultdict', 'defaultdict(${1:int})', 'Dict subclass that calls a factory function for missing keys'],
    ['deque', 'deque(${1:iterable})', 'Double-ended queue with O(1) appends/pops'],
    ['OrderedDict', 'OrderedDict()', 'Dict that remembers insertion order'],
  ],
  heapq: [
    ['heappush', 'heappush(${1:heap}, ${2:item})', 'Push item onto heap, maintaining heap invariant'],
    ['heappop', 'heappop(${1:heap})', 'Pop and return smallest item from heap'],
    ['heapify', 'heapify(${1:x})', 'Transform list x into a heap in-place in O(n)'],
    ['nlargest', 'nlargest(${1:n}, ${2:iterable})', 'Return list with the n largest elements'],
    ['nsmallest', 'nsmallest(${1:n}, ${2:iterable})', 'Return list with the n smallest elements'],
  ],
  bisect: [
    ['bisect_left', 'bisect_left(${1:a}, ${2:x})', 'Locate insertion point for x in sorted list a (left)'],
    ['bisect_right', 'bisect_right(${1:a}, ${2:x})', 'Locate insertion point for x in sorted list a (right)'],
    ['insort', 'insort(${1:a}, ${2:x})', 'Insert x in sorted list a'],
  ],
  itertools: [
    ['permutations', 'permutations(${1:iterable}, ${2:r})', 'Successive r-length permutations'],
    ['combinations', 'combinations(${1:iterable}, ${2:r})', 'r-length subsequences'],
    ['accumulate', 'accumulate(${1:iterable})', 'Running totals'],
    ['product', 'product(${1:*iterables})', 'Cartesian product of input iterables'],
    ['chain', 'chain(${1:*iterables})', 'Chain iterables together'],
    ['groupby', 'groupby(${1:iterable})', 'Group consecutive equal keys'],
  ],
  string: [
    ['ascii_lowercase', 'ascii_lowercase', 'abcdefghijklmnopqrstuvwxyz'],
    ['ascii_uppercase', 'ascii_uppercase', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
    ['ascii_letters', 'ascii_letters', 'All ASCII letters'],
    ['digits', 'digits', '0123456789'],
    ['punctuation', 'punctuation', 'ASCII punctuation characters'],
  ],
  re: [
    ['findall', 'findall(${1:pattern}, ${2:string})', 'Return all non-overlapping matches'],
    ['search', 'search(${1:pattern}, ${2:string})', 'Scan through string for first match'],
    ['match', 'match(${1:pattern}, ${2:string})', 'Match pattern at start of string'],
    ['sub', 'sub(${1:pattern}, ${2:repl}, ${3:string})', 'Replace matches with repl'],
    ['split', 'split(${1:pattern}, ${2:string})', 'Split string by occurrences of pattern'],
  ],
};

const OBJECT_METHODS = [
  // List methods
  ['append', 'append(${1:x})', 'list.append(x) — Add item to end of list'],
  ['extend', 'extend(${1:iterable})', 'list.extend(iterable) — Extend list with items'],
  ['insert', 'insert(${1:i}, ${2:x})', 'list.insert(i, x) — Insert x at index i'],
  ['pop', 'pop(${1:i})', 'list/dict/set.pop() — Remove and return item'],
  ['remove', 'remove(${1:x})', 'list/set.remove(x) — Remove first occurrence of x'],
  ['sort', 'sort(${1:key=None, reverse=False})', 'list.sort() — Sort list in place'],
  ['reverse', 'reverse()', 'list.reverse() — Reverse list in place'],
  ['clear', 'clear()', 'Remove all items'],
  ['copy', 'copy()', 'Return a shallow copy'],
  ['index', 'index(${1:x})', 'Return index of first occurrence of x'],
  ['count', 'count(${1:x})', 'Return number of occurrences of x'],

  // String methods
  ['lower', 'lower()', 'str.lower() — Return lowercase string'],
  ['upper', 'upper()', 'str.upper() — Return uppercase string'],
  ['strip', 'strip(${1:chars})', 'str.strip() — Strip leading/trailing whitespace'],
  ['lstrip', 'lstrip()', 'str.lstrip() — Strip leading whitespace'],
  ['rstrip', 'rstrip()', 'str.rstrip() — Strip trailing whitespace'],
  ['split', 'split(${1:sep})', 'str.split(sep) — Split string into list'],
  ['rsplit', 'rsplit(${1:sep})', 'str.rsplit(sep) — Split string from right'],
  ['join', 'join(${1:iterable})', 'str.join(iterable) — Join strings with separator'],
  ['replace', 'replace(${1:old}, ${2:new})', 'str.replace(old, new) — Replace substring'],
  ['find', 'find(${1:sub})', 'str.find(sub) — Return lowest index or -1'],
  ['rfind', 'rfind(${1:sub})', 'str.rfind(sub) — Return highest index or -1'],
  ['startswith', 'startswith(${1:prefix})', 'str.startswith(prefix) — Check prefix'],
  ['endswith', 'endswith(${1:suffix})', 'str.endswith(suffix) — Check suffix'],
  ['isdigit', 'isdigit()', 'str.isdigit() — True if all characters are digits'],
  ['isalpha', 'isalpha()', 'str.isalpha() — True if all characters are alphabetic'],
  ['isalnum', 'isalnum()', 'str.isalnum() — True if alphanumeric'],
  ['isspace', 'isspace()', 'str.isspace() — True if whitespace'],
  ['title', 'title()', 'str.title() — Titlecased version of string'],
  ['capitalize', 'capitalize()', 'str.capitalize() — Capitalize first character'],
  ['zfill', 'zfill(${1:width})', 'str.zfill(width) — Pad with leading zeros'],
  ['format', 'format(${1:*args})', 'str.format() — Format string'],

  // Dict methods
  ['get', 'get(${1:key}, ${2:default})', 'dict.get(key, default) — Safe lookup'],
  ['keys', 'keys()', 'dict.keys() — View of dictionary keys'],
  ['values', 'values()', 'dict.values() — View of dictionary values'],
  ['items', 'items()', 'dict.items() — View of (key, value) pairs'],
  ['setdefault', 'setdefault(${1:key}, ${2:default})', 'dict.setdefault(key, default)'],
  ['update', 'update(${1:other})', 'dict/set.update(other) — Merge entries'],

  // Set methods
  ['add', 'add(${1:elem})', 'set.add(elem) — Add element to set'],
  ['discard', 'discard(${1:elem})', 'set.discard(elem) — Remove if present'],
  ['union', 'union(${1:other})', 'set.union(other) — Return union set'],
  ['intersection', 'intersection(${1:other})', 'set.intersection(other) — Return intersection'],
  ['difference', 'difference(${1:other})', 'set.difference(other) — Return difference'],
  ['issubset', 'issubset(${1:other})', 'set.issubset(other)'],
  ['issuperset', 'issuperset(${1:other})', 'set.issuperset(other)'],
];

const BUILTIN_FUNCTIONS = [
  ['len', 'len(${1:obj})', 'Return the length of an object'],
  ['range', 'range(${1:stop})', 'Sequence of numbers from 0 to stop-1'],
  ['enumerate', 'enumerate(${1:iterable})', 'Yield (index, item) pairs'],
  ['zip', 'zip(${1:*iterables})', 'Iterate over several iterables in parallel'],
  ['sorted', 'sorted(${1:iterable})', 'Return a new sorted list'],
  ['reversed', 'reversed(${1:seq})', 'Return a reverse iterator'],
  ['sum', 'sum(${1:iterable})', 'Sum of items in iterable'],
  ['min', 'min(${1:iterable})', 'Return smallest item'],
  ['max', 'max(${1:iterable})', 'Return largest item'],
  ['abs', 'abs(${1:x})', 'Return absolute value of x'],
  ['round', 'round(${1:number}, ${2:ndigits})', 'Round a number'],
  ['pow', 'pow(${1:base}, ${2:exp})', 'Return base**exp'],
  ['divmod', 'divmod(${1:a}, ${2:b})', 'Return (a // b, a % b)'],
  ['any', 'any(${1:iterable})', 'True if any element is truthy'],
  ['all', 'all(${1:iterable})', 'True if all elements are truthy'],
  ['map', 'map(${1:func}, ${2:iterable})', 'Apply func to every item'],
  ['filter', 'filter(${1:func}, ${2:iterable})', 'Filter items where func returns true'],
  ['int', 'int(${1:x})', 'Convert value to integer'],
  ['float', 'float(${1:x})', 'Convert value to float'],
  ['str', 'str(${1:x})', 'Convert value to string'],
  ['bool', 'bool(${1:x})', 'Convert value to boolean'],
  ['list', 'list(${1:iterable})', 'Create a list'],
  ['dict', 'dict()', 'Create a dictionary'],
  ['set', 'set(${1:iterable})', 'Create a set'],
  ['tuple', 'tuple(${1:iterable})', 'Create a tuple'],
  ['ord', 'ord(${1:c})', 'Return Unicode code point for character'],
  ['chr', 'chr(${1:i})', 'Return character for Unicode code point'],
  ['isinstance', 'isinstance(${1:obj}, ${2:type})', 'Check if obj is instance of type'],
  ['print', 'print(${1:value})', 'Print to stdout'],
];

const KEYWORDS_AND_MODULES = [
  'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or',
  'break', 'continue', 'pass', 'def', 'class', 'import', 'from', 'as',
  'lambda', 'try', 'except', 'finally', 'with', 'True', 'False', 'None',
  'math', 'collections', 'heapq', 'bisect', 'itertools', 'string', 're',
];

let completionRegistered = false;

export function registerPythonCompletions(monacoInstance) {
  if (completionRegistered) return;
  completionRegistered = true;

  monacoInstance.languages.registerCompletionItemProvider('python', {
    triggerCharacters: ['.'],
    provideCompletionItems(model, position) {
      const textUntilPos = model.getValueInRange({
        startLineNumber: position.lineNumber,
        startColumn: 1,
        endLineNumber: position.lineNumber,
        endColumn: position.column,
      });

      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };

      // Check if user is typing after a dot: e.g. `math.` or `nums.ap`
      const dotMatch = textUntilPos.match(/([a-zA-Z_]\w*)\.[a-zA-Z_]*$/);
      if (dotMatch) {
        const prefix = dotMatch[1];
        const list = MODULE_METHODS[prefix] || OBJECT_METHODS;
        return {
          suggestions: list.map(([label, insertText, detail]) => ({
            label,
            kind: monacoInstance.languages.CompletionItemKind.Method,
            insertText,
            insertTextRules: insertText.includes('${')
              ? monacoInstance.languages.CompletionItemInsertTextRule.InsertAsSnippet
              : undefined,
            detail,
            range,
          })),
        };
      }

      const suggestions = [
        ...BUILTIN_FUNCTIONS.map(([label, insertText, detail]) => ({
          label,
          kind: monacoInstance.languages.CompletionItemKind.Function,
          insertText,
          insertTextRules:
            monacoInstance.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail,
          range,
        })),
        ...KEYWORDS_AND_MODULES.map((kw) => ({
          label: kw,
          kind: MODULE_METHODS[kw]
            ? monacoInstance.languages.CompletionItemKind.Module
            : monacoInstance.languages.CompletionItemKind.Keyword,
          insertText: kw,
          range,
        })),
      ];

      return { suggestions };
    },
  });
}
