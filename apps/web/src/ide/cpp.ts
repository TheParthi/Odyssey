import { completeAnyWord, completeFromList } from '@codemirror/autocomplete';
import { cpp, cppLanguage } from '@codemirror/lang-cpp';
import type { Extension } from '@codemirror/state';

/**
 * C++ in the editor: the grammar of @codemirror/lang-cpp (MIT) for colours and indentation, and
 * completion from two honest sources — the C++ keywords and common standard-library names listed
 * below, and the words already in the learner's own file. It is not IntelliSense (no type
 * information), and the page does not call it that. Errors come from the real compiler on Run.
 */
const WORDS: ReadonlyArray<[string, string]> = [
  ...[
    'auto', 'bool', 'break', 'case', 'char', 'class', 'const', 'constexpr', 'continue', 'default', 'delete', 'do', 'double', 'else', 'enum', 'false', 'float', 'for',
    'if', 'inline', 'int', 'long', 'namespace', 'new', 'nullptr', 'private', 'protected', 'public', 'return', 'short', 'signed', 'sizeof', 'static', 'struct', 'switch',
    'template', 'this', 'true', 'typename', 'unsigned', 'using', 'virtual', 'void', 'while',
  ].map((w): [string, string] => [w, 'keyword']),
  ...[
    'vector', 'string', 'map', 'unordered_map', 'set', 'unordered_set', 'multiset', 'pair', 'tuple', 'deque', 'queue', 'priority_queue', 'stack', 'array', 'bitset',
    'optional', 'string_view', 'greater', 'less',
  ].map((w): [string, string] => [w, 'type']),
  ...[
    'sort', 'stable_sort', 'reverse', 'min', 'max', 'min_element', 'max_element', 'accumulate', 'lower_bound', 'upper_bound', 'binary_search', 'swap', 'fill', 'count',
    'find', 'unique', 'next_permutation', 'gcd', 'lcm', 'abs', 'to_string', 'stoi', 'stoll', 'make_pair', 'push_back', 'emplace_back', 'pop_back', 'size', 'empty',
    'begin', 'end', 'insert', 'erase', 'front', 'back', 'top', 'push', 'pop',
  ].map((w): [string, string] => [w, 'function']),
];

export function cppSupport(): Extension {
  return [
    cpp(),
    cppLanguage.data.of({ autocomplete: completeFromList(WORDS.map(([label, type]) => ({ label, type }))) }),
    cppLanguage.data.of({ autocomplete: completeAnyWord }),
  ];
}
