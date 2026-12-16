import { completeAnyWord, completeFromList } from '@codemirror/autocomplete';
import { python, pythonLanguage } from '@codemirror/lang-python';
import type { Extension } from '@codemirror/state';

/**
 * Python in the editor: the grammar of @codemirror/lang-python (MIT) for colours and indentation.
 * Completion comes from honest sources only — the package's own list of Python keywords and
 * builtins plus the names the file itself defines (both part of `python()`), the common
 * standard-library names listed below, and the words already in the learner's file. It is not
 * IntelliSense (no type information). Errors come from the real interpreter (CPython via Pyodide) on Run.
 */
const WORDS: ReadonlyArray<[string, string]> = [
  ...[
    'collections', 'deque', 'defaultdict', 'Counter', 'OrderedDict', 'namedtuple', 'heapq', 'heappush', 'heappop', 'heapify', 'bisect', 'bisect_left', 'bisect_right',
    'itertools', 'permutations', 'combinations', 'accumulate', 'product', 'functools', 'lru_cache', 'cache', 'reduce', 'math', 'gcd', 'inf', 'sqrt', 'isqrt',
    'dataclasses', 'dataclass', 'typing', 'Optional', 'List', 'Dict', 'abc', 'ABC', 'abstractmethod', 'sys', 'stdin', 'argv', 'setrecursionlimit', 'readline',
  ].map((w): [string, string] => [w, 'namespace']),
  ...[
    'append', 'appendleft', 'pop', 'popleft', 'extend', 'insert', 'remove', 'sort', 'reverse', 'split', 'strip', 'join', 'items', 'keys', 'values', 'get',
    'setdefault', 'add', 'discard', 'update', 'startswith', 'endswith', 'format', 'lower', 'upper', 'replace', 'find', 'count', 'most_common',
  ].map((w): [string, string] => [w, 'method']),
];

export function pythonSupport(): Extension {
  return [
    python(),
    pythonLanguage.data.of({ autocomplete: completeFromList(WORDS.map(([label, type]) => ({ label, type }))) }),
    pythonLanguage.data.of({ autocomplete: completeAnyWord }),
  ];
}
