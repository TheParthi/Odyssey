import { completeAnyWord, completeFromList } from '@codemirror/autocomplete';
import { java, javaLanguage } from '@codemirror/lang-java';
import type { Extension } from '@codemirror/state';

/**
 * Java in the editor: the grammar of @codemirror/lang-java (MIT) for colours and indentation. Completion comes from two honest sources — the Java keywords and common
 * java.lang / java.util names listed below, and the words already in the learner's own file. It is
 * not IntelliSense (no type information). Errors come from the real compiler (TeaVM javac) on Run.
 */
const WORDS: ReadonlyArray<[string, string]> = [
  ...[
    'abstract', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'continue', 'default', 'do', 'double', 'else', 'enum', 'extends', 'false', 'final', 'finally',
    'float', 'for', 'if', 'implements', 'import', 'instanceof', 'int', 'interface', 'long', 'new', 'null', 'private', 'protected', 'public', 'record', 'return', 'short',
    'static', 'super', 'switch', 'this', 'throw', 'throws', 'true', 'try', 'var', 'void', 'while',
  ].map((w): [string, string] => [w, 'keyword']),
  ...[
    'String', 'StringBuilder', 'Integer', 'Long', 'Double', 'Boolean', 'Character', 'Math', 'Object', 'List', 'ArrayList', 'LinkedList', 'Map', 'HashMap', 'TreeMap',
    'Set', 'HashSet', 'TreeSet', 'Deque', 'ArrayDeque', 'Queue', 'PriorityQueue', 'Arrays', 'Collections', 'Comparator', 'Optional', 'Iterator',
  ].map((w): [string, string] => [w, 'type']),
  ...[
    'length', 'charAt', 'substring', 'equals', 'compareTo', 'append', 'toString', 'size', 'isEmpty', 'add', 'get', 'set', 'put', 'getOrDefault', 'containsKey',
    'contains', 'remove', 'poll', 'peek', 'offer', 'push', 'pop', 'sort', 'max', 'min', 'abs', 'parseInt', 'parseLong', 'valueOf', 'println', 'print',
  ].map((w): [string, string] => [w, 'function']),
];

export function javaSupport(): Extension {
  return [
    java(),
    javaLanguage.data.of({ autocomplete: completeFromList(WORDS.map(([label, type]) => ({ label, type }))) }),
    javaLanguage.data.of({ autocomplete: completeAnyWord }),
  ];
}
