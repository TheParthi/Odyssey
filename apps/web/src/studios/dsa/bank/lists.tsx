import { ALGORITHMS, ALGORITHM_FOR_PROBLEM, foreignSupport, type AlgorithmDef } from '@odyssey/engine-dsa/algo';
import type { CatalogueEntry } from '../../../content/dsa-bank/catalogue-source.js';
import { languageById } from '../../../ide/languages.js';
import { difficultyFromWord } from '../../../app/lists/difficulty.js';
import type { Lang, ListItem, Tier } from '../../../app/lists/types.js';

/**
 * What the DSA lists need to say about one catalogue id, from real registries only: whether a
 * workspace exists, and which languages really run for it.
 */
const DEF = new Map(ALGORITHMS.map((a) => [a.id, a]));
const JAVA_ON = languageById('java').available;
const langCache = new Map<string, ReadonlyArray<Lang>>();

export function dsaLanguages(catalogueId: string): ReadonlyArray<Lang> {
  const algo = ALGORITHM_FOR_PROBLEM.get(catalogueId);
  if (algo === undefined) return [];
  const hit = langCache.get(algo);
  if (hit !== undefined) return hit;
  const def = DEF.get(algo);
  const foreign = def !== undefined && foreignSupport(def as unknown as AlgorithmDef<unknown, unknown>).ok;
  // JavaScript: every built problem. C++: only where the foreign judge supports the signature.
  // Java: only once its runner is enabled in languages.ts, and then under the same condition.
  const langs: Lang[] = ['js'];
  if (foreign) langs.push('cpp');
  if (foreign && JAVA_ON) langs.push('java');
  langCache.set(algo, langs);
  return langs;
}

export const DSA_TIER: Readonly<Record<string, Tier>> = { Basic: 1, Core: 2, Pro: 3 };

/**
 * The topic a problem is listed under. The two source lists disagree on names ("Linked List" and
 * "Linked-List"), one of them carries a builder's note as a topic, and a few rows carry a
 * neighbour's title where the topic should be. On screen every problem stands under one of the
 * topics below, in the order a learner meets them: fundamentals first, then arrays and searching,
 * linear structures, trees, graphs and dynamic programming (owner, 2026-12-14). The catalogue
 * keeps the source's own words; this is only how the list is arranged.
 */
export const DSA_TOPIC_ORDER: ReadonlyArray<string> = [
  'Programming Fundamentals',
  'Pattern Printing',
  'Mathematics',
  'Sorting',
  'Arrays',
  'Hashing',
  'Binary Search',
  'Strings',
  'Linked List',
  'Recursion & Backtracking',
  'Bit Manipulation',
  'Stack & Queues',
  'Sliding Window & Two Pointers',
  'Heaps',
  'Greedy Algorithms',
  'Binary Trees',
  'Binary Search Trees',
  'General & N-ary Trees',
  'Graphs',
  'Dynamic Programming',
  'Tries',
  'Ordered Sets & Maps',
  'Range Data Structures',
];
const TOPIC_ALIAS: Readonly<Record<string, string>> = {
  'Linked-List': 'Linked List',
  'Stack / Queues': 'Stack & Queues',
  Recursion: 'Recursion & Backtracking',
  'Sliding Window / 2 Pointer': 'Sliding Window & Two Pointers',
  'Strings (Advanced Algo)': 'Strings',
  'Time Complexity': 'Programming Fundamentals',
  'Beginner Problems': 'Programming Fundamentals',
};
const ids = (topic: string, list: string): ReadonlyArray<[string, string]> => list.split(' ').map((id) => [id, topic]);
/** Problems whose source topic is missing or is not a topic: placed by what the problem is about. */
export const TOPIC_BY_ID: ReadonlyMap<string, string> = new Map([
  ...ids('Arrays', 'x002 x003 x012'),
  ...ids('Hashing', 'x004 x005 x006 x007 x019 x020 x021 x022 x069'),
  ...ids('Sliding Window & Two Pointers', 'x008 x009 x010 x011 x016 x018 x023 x028 x029'),
  ...ids('Stack & Queues', 'x013 x014 x024 x025'),
  ...ids('Binary Search', 'x015 x026 x027 x031 t1471'),
  ...ids('Strings', 'x017 x067 x068'),
  ...ids('Graphs', 'x030 x033 x043 x062 x063 lc2097'),
  ...ids('Dynamic Programming', 'x032 x037 x038 x039 x064 x065'),
  ...ids('Binary Search Trees', 'x034 x035 x036 x040 x041 x042 x044 x045 t1476'),
  ...ids('Linked List', 'x046 x047 x048 t1464'),
  ...ids('Tries', 'x049 x050 x051 x052 x053'),
  ...ids('Heaps', 'x054 x055 x056 x057 x058 x059 x060 x061'),
  ...ids('Binary Trees', 'x066 x070 x071 x072 x073 t1461 t1473 t1475'),
  ...ids('Sorting', 't1470 t1472'),
]);
const KNOWN_TOPIC = new Set(DSA_TOPIC_ORDER);
/** Shown for a problem no rule above places; it sorts last. */
export const DSA_TOPIC_OTHER = 'More problems';

/** A source topic word on its own (a chip, a second-list label): the same aliases, no id rules. */
export function dsaTopic(topic: string): string {
  const t = TOPIC_ALIAS[topic.trim()] ?? topic.trim();
  return KNOWN_TOPIC.has(t) ? t : DSA_TOPIC_OTHER;
}

/** The topic one catalogue entry is listed under. */
export function dsaTopicOf(e: Pick<CatalogueEntry, 'id' | 'topic' | 'suggestedFamily'>): string {
  const byId = TOPIC_BY_ID.get(e.id);
  if (byId !== undefined) return byId;
  if (e.suggestedFamily === 'two-pointer') return 'Sliding Window & Two Pointers';
  return dsaTopic(e.topic);
}

/** Where a topic stands in the list; an unplaced one goes last. */
export function dsaTopicRank(topic: string): number {
  const i = DSA_TOPIC_ORDER.indexOf(topic);
  return i === -1 ? DSA_TOPIC_ORDER.length : i;
}

/**
 * The source's own words (Basic, Core, Pro) decide the tier; the list shows the plain word for
 * that tier (Easy, Medium, Hard), one scale across every studio. The source label stays in the
 * catalogue, and the sources are credited on `#/credits`.
 */
export function dsaDifficulty(e: CatalogueEntry | undefined): ListItem['difficulty'] {
  return difficultyFromWord(e?.difficulty ?? null);
}
