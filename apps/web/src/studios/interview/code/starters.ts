import type { Answer, CodeTask, Field } from './types.js';

/**
 * What the editor opens with, in each language: the input already read and the loop over the
 * requests already there. The learner writes only the part that thinks.
 */

const ADD: Readonly<Record<'java' | 'cpp', Readonly<Record<Answer, string>>>> = {
  java: { text: 'answers.add(someText)', number: 'answers.add(someLong)', 'yes or no': 'answers.add(true)', 'list of texts': 'answers.add(someList), a List<Object>' },
  cpp: { text: 'answers.push_back(text(someText))', number: 'answers.push_back(integer_value(someNumber))', 'yes or no': 'answers.push_back(boolean_value(true))', 'list of texts': 'answers.push_back(list(someTexts)), where someTexts is a std::vector<Value> of text(...)' },
};
const READ = 'Work out the answer for this request, then keep it:';
const KEEP = 'Keep here what you must remember from one request to the next.';

function javaRead(f: Field, from: string): string {
  const get = `${from}.get("${f.name}")`;
  if (f.kind === 'number') return `long ${f.name} = Json.lng(${get});`;
  if (f.kind === 'text') return `String ${f.name} = Json.str(${get});`;
  return `List<Object> ${f.name} = Json.list(${get});`;
}
function cppRead(f: Field, from: string): string {
  const get = `at(${from}, "${f.name}")`;
  if (f.kind === 'number') return `long long ${f.name} = integer(${get});`;
  if (f.kind === 'text') return `std::string ${f.name} = str(${get});`;
  return `const std::vector<Value>& ${f.name} = items(${get});`;
}

function javascript(t: CodeTask): string {
  return [
    'function solve(input) {',
    `  const { ${[...t.settings.map((f) => f.name), 'requests'].join(', ')} } = input;`,
    '  const answers = [];',
    `  // ${KEEP}`,
    '',
    '  for (const request of requests) {',
    `    const { ${t.request.map((f) => f.name).join(', ')} } = request;`,
    `    // ${READ} answers.push(...)`,
    '',
    '  }',
    '  return answers;',
    '}',
    '',
  ].join('\n');
}

function java(t: CodeTask): string {
  return [
    'import java.util.*;',
    '',
    'public final class Solution {',
    '  public static Object solve(Object input) {',
    '    Map<String, Object> in = Json.map(input);',
    '    List<Object> answers = new ArrayList<>();',
    ...t.settings.flatMap((f) => (f.kind === 'records' ? [] : [`    ${javaRead(f, 'in')}`])),
    `    // ${KEEP}`,
    '',
    ...t.settings.flatMap((f) =>
      f.kind !== 'records'
        ? []
        : [`    for (Object one : Json.list(in.get("${f.name}"))) {`, `      Map<String, Object> ${f.one} = Json.map(one);`, ...f.fields.map((x) => `      ${javaRead(x, f.one)}`), `      // Keep this ${f.one} for later.`, '', '    }'],
    ),
    '    for (Object one : Json.list(in.get("requests"))) {',
    '      Map<String, Object> request = Json.map(one);',
    ...t.request.map((f) => `      ${javaRead(f, 'request')}`),
    `      // ${READ} ${ADD.java[t.answer]}`,
    '',
    '    }',
    '    return answers;',
    '  }',
    '}',
    '',
  ].join('\n');
}

function cpp(t: CodeTask): string {
  return [
    '#include <map>',
    '#include <string>',
    '#include <vector>',
    '#include "odyssey.hpp"',
    'using namespace odyssey;',
    '',
    'Value solve(const Value& input) {',
    '  std::vector<Value> answers;',
    ...t.settings.flatMap((f) => (f.kind === 'records' ? [] : [`  ${cppRead(f, 'input')}`])),
    `  // ${KEEP}`,
    '',
    ...t.settings.flatMap((f) => (f.kind !== 'records' ? [] : [`  for (const Value& ${f.one} : items(at(input, "${f.name}"))) {`, ...f.fields.map((x) => `    ${cppRead(x, f.one)}`), `    // Keep this ${f.one} for later.`, '', '  }'])),
    '  for (const Value& request : items(at(input, "requests"))) {',
    ...t.request.map((f) => `    ${cppRead(f, 'request')}`),
    `    // ${READ} ${ADD.cpp[t.answer]}`,
    '',
    '  }',
    '  return list(answers);',
    '}',
    '',
  ].join('\n');
}

function python(t: CodeTask): string {
  return [
    'def solve(input):',
    ...t.settings.map((f) => `    ${f.name} = input["${f.name}"]`),
    '    answers = []',
    `    # ${KEEP}`,
    '',
    '    for request in input["requests"]:',
    ...t.request.map((f) => `        ${f.name} = request["${f.name}"]`),
    `        # ${READ} answers.append(...)`,
    '',
    '    return answers',
    '',
  ].join('\n');
}

export const startersOf = (t: CodeTask) => ({ javascript: javascript(t), java: java(t), cpp: cpp(t), python: python(t) }) as const;
