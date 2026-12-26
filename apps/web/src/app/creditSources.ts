/**
 * Every source and every piece of other people's software Odyssey uses, in one place.
 *
 * The owner's instruction (2026-12-11): practice lists must not carry a source's brand name on
 * every row, filter or problem line — the credit moves here, it is not removed. A problem page
 * carries one neutral "Sources and credits" link that opens the section it belongs to
 * (`#/credits/<id>`), so nothing becomes anonymous.
 *
 * Nothing here is written from memory. Each entry's `used`, `licence` and `link` come from a
 * file in this repository, named in `evidence`:
 *   - `apps/web/src/content/dsa-bank/sources/*` (the DSA checklist, the sheet, the site check)
 *   - `apps/web/src/content/sql-bank/{tuf-facts,leetcode-facts,doocs-facts,source-check}*`
 *   - `apps/web/src/content/sysdesign-bank/references.ts`,
 *     `packages/engine-sysdesign/src/bank/credits.ts`
 *   - `packages/engine-lld/src/bank/**` credit fields
 *   - `apps/web/public/toolchains/teavm-javac/PROVENANCE.md`, `docs/DEPENDENCIES.md`,
 *     and each package's own `package.json` `license` field (checked by `Credits.test.tsx`).
 * Where a licence is not stated by the source, the entry says exactly that. None is guessed.
 */

export interface CreditEntry {
  /** Stable anchor: `#/credits/<id>`. Never renamed — problem pages link to it. */
  readonly id: string;
  readonly name: string;
  /** What Odyssey took from it, in plain words. */
  readonly used: string;
  /** The licence as the source states it, or an explicit "not stated". */
  readonly licence: string;
  readonly links: ReadonlyArray<{ readonly label: string; readonly url: string }>;
  /** Where in Odyssey it shows up, so a learner can tell why it is credited. */
  readonly where: string;
  /** The file in this repository that records the fact. */
  readonly evidence: string;
}

export interface RuntimeEntry extends CreditEntry {
  /** The npm package the version is pinned in, when it is one. */
  readonly pkg?: string;
  readonly version: string;
}

/** Practice material: lists, sheets and problem pages Odyssey read, and what it read from them. */
export const SOURCES: ReadonlyArray<CreditEntry> = [
  {
    id: 'dsa-checklist',
    name: 'TakeUForward — DSA practice checklist',
    used: 'Problem titles, topics, row numbers and the difficulty each row was labelled with, from the checklist export the owner supplied. No statement, editorial text or solution was copied: every statement, explanation and test in Odyssey is its own.',
    licence: 'Not stated for the checklist export. Facts only (titles, topics, labels) were recorded.',
    links: [{ label: 'takeuforward.org', url: 'https://takeuforward.org/' }],
    where: 'The DSA problem bank: which problems exist, their topic groups and their difficulty.',
    evidence: 'apps/web/src/content/dsa-bank/source/tuf.raw.txt, catalogue.generated.ts',
  },
  {
    id: 'a2z-sheet',
    name: "Striver's A2Z DSA Sheet by takeUforward",
    used: "The Odyssey Sheet's sequence: 495 positions in 20 steps, with the sheet's own steps, sections and item selection and the titles as printed. Order read on 2026-12-07 from the live page. 16 contest entries are left out. Problem statements are Odyssey's own.",
    licence: 'Not stated on the sheet page. Order and titles only were recorded.',
    links: [
      { label: 'The live sheet', url: 'https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet' },
      { label: 'The sheet page the sequence is credited to', url: 'https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/' },
    ],
    where: 'The Odyssey Sheet, and the second listing for a DSA problem that appears in both lists.',
    evidence: 'apps/web/src/content/dsa-bank/sources/odyssey-sheet.json (name, credit, source, counts)',
  },
  {
    id: 'dsa-site-check',
    name: 'TakeUForward article pages (the DSA source check)',
    used: 'Pages opened during the source check for problems that are in neither supplied list, so they could be practised. For each one Odyssey recorded the page URL, the date it was checked and the basis — facts only.',
    licence: 'Not stated. Nothing was copied from the pages.',
    links: [{ label: 'takeuforward.org blogs', url: 'https://takeuforward.org/blogs/data-structure-and-algorithm' }],
    where: 'DSA problems whose page says they are in neither list; each keeps a link to the page it was found on.',
    evidence: 'apps/web/src/content/dsa-bank/sources/dsa-sources.jsonl',
  },
  {
    id: 'sql-checklist',
    name: 'TakeUForward — SQL rows of the Combined SQL Practice Checklist',
    used: 'Row numbers, titles, sections and printed difficulty. For the rows whose page was opened in the owner’s browser, the title and difficulty were recorded and the rules summarized in Odyssey’s own words; each date is on the problem’s status ladder.',
    licence: 'Not stated. Facts only were recorded; no statement text was copied.',
    links: [{ label: 'takeuforward.org', url: 'https://takeuforward.org/' }],
    where: 'The SQL problem bank: which rows exist, their sections and their difficulty.',
    evidence: 'apps/web/src/content/sql-bank/tuf-facts.ts, catalogue.generated.ts',
  },
  {
    id: 'leetcode',
    name: 'LeetCode — problem pages',
    used: 'Problem number, title, difficulty and tags, recorded from pages opened in the owner’s browser, plus a published index used to confirm numbers and difficulties. Odyssey writes its own statement, data and tests for every problem; no problem text is copied.',
    licence: "Not an open licence: LeetCode's own terms of service apply to its site. Odyssey stores facts (number, title, difficulty, tags) and links out.",
    links: [{ label: 'leetcode.com', url: 'https://leetcode.com/problemset/' }],
    where: 'SQL problem rows that cite a LeetCode problem, and DSA problems whose title is also a LeetCode problem.',
    evidence: 'apps/web/src/content/sql-bank/leetcode-facts.generated.ts, source-check.generated.ts',
  },
  {
    id: 'doocs-leetcode',
    name: 'doocs/leetcode',
    used: 'Where a LeetCode statement is for subscribers only, the free doocs/leetcode page with the same title was opened instead and its facts recorded ("verified via an alternate source"), with the date.',
    licence: 'CC BY-SA 4.0, as stated by the project.',
    links: [
      { label: 'github.com/doocs/leetcode', url: 'https://github.com/doocs/leetcode' },
      { label: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
    ],
    where: 'SQL problems whose status ladder says the source was verified through an alternate page.',
    evidence: 'apps/web/src/content/sql-bank/doocs-facts.ts (DOOCS_CREDIT, DOOCS_LICENSE_URL)',
  },
  {
    id: 'system-design-primer',
    name: 'The System Design Primer (donnemartin)',
    used: "Background reading for System Design items: the README index headings only, with Odyssey's one-line reading of each heading. No section body was read or copied.",
    licence: 'CC BY 4.0, named in the project README’s License section (LICENSE.txt itself not read). Checked 2026-12-07.',
    links: [{ label: 'github.com/donnemartin/system-design-primer', url: 'https://github.com/donnemartin/system-design-primer' }],
    where: 'The references listed against System Design bank items.',
    evidence: 'apps/web/src/content/sysdesign-bank/references.ts',
  },
  {
    id: 'sd-checklist',
    name: 'System Design Practice Checklist, and AlgoMaster',
    used: 'The checklist the owner supplied gives each System Design problem a number, title, topics, difficulty and a Premium marker — no URLs. A web search on 2026-12-07 returned the same titles on AlgoMaster’s practice pages, which is recorded as a finding from search results: no page was opened by a person, and ownership is not asserted. Every scenario, dataset and solution in Odyssey is its own.',
    licence: 'Not stated by either. Nothing was copied.',
    links: [{ label: 'AlgoMaster — System Design practice', url: 'https://algomaster.io/practice/system-design' }],
    where: 'The System Design problem bank.',
    evidence: 'packages/engine-sysdesign/src/bank/credits.ts, apps/web/src/content/sysdesign-bank/source-dataset/sd-rows.json',
  },
  {
    id: 'sd-interview',
    name: 'System Design interview references',
    used: 'Reading Odyssey links against its 18 interview prompts: ByteByteGo, Hello Interview and karanpratapsingh/system-design. The links were found by search; the designs, rubrics and model answers are Odyssey’s own.',
    licence: 'Each site keeps its own terms; none is restated here, and nothing was copied.',
    links: [
      { label: 'ByteByteGo', url: 'https://bytebytego.com/' },
      { label: 'Hello Interview', url: 'https://www.hellointerview.com/learn/system-design' },
      { label: 'karanpratapsingh/system-design', url: 'https://github.com/karanpratapsingh/system-design' },
    ],
    where: 'The interview prompts in the System Design studio.',
    evidence: 'packages/engine-sysdesign/src/interview/*.ts (each prompt’s credit links)',
  },
  {
    id: 'awesome-lld',
    name: 'awesome-low-level-design (ashishps1), and GeeksforGeeks',
    used: 'The public problem list was used for the LLD problems that are not in the owner’s brief, and each LLD problem links the reading a search returned for it. Every requirement set, design, test and explanation is Odyssey’s own.',
    licence: 'Not recorded in this repository for either; Odyssey links out rather than reproducing anything.',
    links: [
      { label: 'github.com/ashishps1/awesome-low-level-design', url: 'https://github.com/ashishps1/awesome-low-level-design' },
      { label: 'geeksforgeeks.org', url: 'https://www.geeksforgeeks.org/' },
    ],
    where: 'The LLD problem bank.',
    evidence: 'packages/engine-lld/src/bank/types.ts (lldCredit), packages/engine-lld/src/bank/batch-*/*.ts',
  },
  {
    id: 'company-reports',
    name: 'Which companies asked a problem',
    used: 'Only the fact that a company is named beside a problem, and a link to the place that says so, read on 2026-12-26. The candidates’ own reports are first-hand; the question lists name companies without proof of each interview, so they can be wrong. No question text, solution or note was copied.',
    licence: 'Daily-Coding-Problem-Solutions, Daily-Coding-Problem and Placement-Resources: MIT. FAANG-Coding-Interview-Questions: GPL-3.0. Tech-Interview-Questions by TrueInterview: CC BY 4.0; we matched its company and question names to our own problems and changed nothing else. The others state no licence; only facts were recorded.',
    links: [
      { label: 'TrueInterview', url: 'https://trueinterview.io' },
      { label: 'kevin-2023-code/Tech-Interview-Questions', url: 'https://github.com/kevin-2023-code/Tech-Interview-Questions' },
      { label: 'prsnt558908/codezym-low-level-design-solutions', url: 'https://github.com/prsnt558908/codezym-low-level-design-solutions' },
      { label: 'hthuwal/iitd-placements-experience', url: 'https://github.com/hthuwal/iitd-placements-experience' },
      { label: 'ombharatiya/FAANG-Coding-Interview-Questions', url: 'https://github.com/ombharatiya/FAANG-Coding-Interview-Questions' },
      { label: 'ruppysuppy/Daily-Coding-Problem-Solutions', url: 'https://github.com/ruppysuppy/Daily-Coding-Problem-Solutions' },
      { label: 'Younes-Charfaoui/Daily-Coding-Problem', url: 'https://github.com/Younes-Charfaoui/Daily-Coding-Problem' },
      { label: 'prakharjadaun/Placement-Resources', url: 'https://github.com/prakharjadaun/Placement-Resources' },
      { label: 'GCT-Open-Source-Community/Interview-Experience-2021', url: 'https://github.com/GCT-Open-Source-Community/Interview-Experience-2021' },
      { label: 'ishaaq48/zoho-interview-experience', url: 'https://github.com/ishaaq48/zoho-interview-experience' },
      { label: 'shumbul/Interview-Experiences', url: 'https://github.com/shumbul/Interview-Experiences' },
      { label: 'yavinav08/Bluebook-IITG', url: 'https://github.com/yavinav08/Bluebook-IITG' },
    ],
    where: 'The company names on problem rows, the “Asked at” filter and the “Asked at” line of each problem.',
    evidence: 'apps/web/src/content/companies/source/*.json, scripts/companies/build.mjs',
  },
  {
    id: 'company-logos',
    name: 'Company logos',
    used: 'The logo beside a company name, trimmed to its edges and set on a white tile. Each logo is a trademark of its company. It is here only to say which company is meant; no company named here has endorsed Odyssey or checked these pages.',
    licence: 'The drawings come from Simple Icons and gilbarbara/logos (CC0), Lobe Icons and theSVG (MIT), and Wikimedia Commons (files marked public domain). These licences cover the drawing, not the trademark.',
    links: [
      { label: 'Simple Icons', url: 'https://github.com/simple-icons/simple-icons' },
      { label: 'gilbarbara/logos', url: 'https://github.com/gilbarbara/logos' },
      { label: 'Lobe Icons', url: 'https://github.com/lobehub/lobe-icons' },
      { label: 'theSVG', url: 'https://github.com/glincker/thesvg' },
      { label: 'Wikimedia Commons', url: 'https://commons.wikimedia.org' },
    ],
    where: 'Problem rows, and the “Asked at” line of each problem.',
    evidence: 'apps/web/src/content/companies/source/logos.json (the origin of every file), apps/web/public/companies/',
  },
];

/**
 * Other people's software that runs on the learner's device. Versions are the pinned ones;
 * `Credits.test.tsx` compares every version and licence here with the installed package, so a
 * dependency bump that is not reflected on this page fails the test suite.
 */
export const RUNTIMES: ReadonlyArray<RuntimeEntry> = [
  {
    id: 'teavm',
    name: 'TeaVM javac (in-browser Java compiler)',
    version: 'playground version directory 4, project head b89345a (2026-11-22)',
    used: 'Compiles and runs the Java a learner writes, entirely in the browser. Odyssey serves the files itself and loads nothing from teavm.org at run time; every file’s SHA-256 is recorded.',
    licence: 'Apache-2.0 as stated in the project README, with a NOTICE that it uses OpenJDK components under GPL v2 with the Classpath Exception. The teavm-javac repository has no LICENSE file; the README statement is the only licence text found (checked 2026-12-08).',
    links: [
      { label: 'github.com/konsoletyper/teavm-javac', url: 'https://github.com/konsoletyper/teavm-javac' },
      { label: 'OpenJDK GPLv2 + Classpath Exception', url: 'https://openjdk.org/legal/gplv2+ce.html' },
    ],
    where: 'The Java option in every workspace that offers one.',
    evidence: 'apps/web/public/toolchains/teavm-javac/PROVENANCE.md',
  },
  {
    id: 'clang',
    name: 'Clang / LLVM, through @yowasp/clang',
    pkg: '@yowasp/clang',
    version: '22.0.0-git20695-13',
    used: 'Compiles and runs the C++ a learner writes, in the browser.',
    licence: 'The @yowasp/clang package states ISC. Clang and LLVM themselves are Apache-2.0 with LLVM exceptions, as stated by the LLVM project.',
    links: [
      { label: '@yowasp/clang', url: 'https://www.npmjs.com/package/@yowasp/clang' },
      { label: 'LLVM licence', url: 'https://llvm.org/LICENSE.txt' },
    ],
    where: 'The C++ option in every workspace that offers one.',
    evidence: 'node_modules/@yowasp/clang/package.json (license), docs/DEPENDENCIES.md',
  },
  {
    id: 'pyodide',
    name: 'Pyodide (CPython compiled to WebAssembly)',
    pkg: 'pyodide',
    version: '314.0.8',
    used: 'Runs the Python a learner writes, in the browser.',
    licence: 'MPL-2.0, as stated by the package.',
    links: [{ label: 'pyodide.org', url: 'https://pyodide.org/' }],
    where: 'The Python option in every workspace that offers one.',
    evidence: 'node_modules/pyodide/package.json (license)',
  },
  {
    id: 'pglite',
    name: 'PGlite (PostgreSQL in WebAssembly)',
    pkg: '@electric-sql/pglite',
    version: '0.6.1',
    used: 'Runs every SQL query in the SQL Studio — a real PostgreSQL on the learner’s device. The version is printed beside each result, because it is a claim about what executed the query.',
    licence: 'Apache-2.0, as stated by the package.',
    links: [{ label: 'pglite.dev', url: 'https://pglite.dev/' }],
    where: 'The SQL Studio and the SQL problem bank. It is the one download a learner is asked about first.',
    evidence: 'node_modules/@electric-sql/pglite/package.json, packages/engine-sql/src/pglite-engine.ts',
  },
  {
    id: 'codemirror',
    name: 'CodeMirror 6',
    pkg: '@codemirror/state',
    version: '6.7.6',
    used: 'The code editor in every workspace: line numbers, the language grammars for JavaScript, C++, Java, Python and SQL, search, lint marks and schema-aware completion.',
    licence: 'MIT, as stated by each @codemirror and @lezer package.',
    links: [{ label: 'codemirror.net', url: 'https://codemirror.net/' }],
    where: 'Every editor a learner types into.',
    evidence: 'node_modules/@codemirror/*/package.json, docs/DEPENDENCIES.md',
  },
  {
    id: 'acorn',
    name: 'Acorn',
    pkg: 'acorn',
    version: '8.19.0',
    used: 'Parses the JavaScript a learner writes, so Odyssey can check and step through it without running anything it has not parsed.',
    licence: 'MIT, as stated by the package.',
    links: [{ label: 'github.com/acornjs/acorn', url: 'https://github.com/acornjs/acorn' }],
    where: 'The JavaScript learner engine.',
    evidence: 'node_modules/acorn/package.json, packages/learner-js/package.json',
  },
  {
    id: 'wasi-shim',
    name: 'browser_wasi_shim',
    pkg: '@bjorn3/browser_wasi_shim',
    version: '0.4.2',
    used: 'Gives the C++ toolchain the file-system and process interface it expects, inside the browser.',
    licence: 'MIT OR Apache-2.0, as stated by the package.',
    links: [{ label: 'github.com/bjorn3/browser_wasi_shim', url: 'https://github.com/bjorn3/browser_wasi_shim' }],
    where: 'The C++ runner.',
    evidence: 'node_modules/@bjorn3/browser_wasi_shim/package.json',
  },
  {
    id: 'clang-format',
    name: 'clang-format, through @wasm-fmt/clang-format',
    pkg: '@wasm-fmt/clang-format',
    version: '23.1.6',
    used: 'Formats the C++ and Java a learner writes, when they ask for it, using the same formatter the toolchain ships with — so the formatting is the real thing and not a guess at it.',
    licence: 'MIT, as stated by the package. clang-format itself is part of LLVM (Apache-2.0 with LLVM exceptions).',
    links: [{ label: '@wasm-fmt/clang-format', url: 'https://www.npmjs.com/package/@wasm-fmt/clang-format' }],
    where: 'The Format action in the C++ and Java editors.',
    evidence: 'node_modules/@wasm-fmt/clang-format/package.json',
  },
  {
    id: 'react',
    name: 'React',
    pkg: 'react',
    version: '19.3.1',
    used: 'The interface itself: every screen, panel and control in Odyssey is a React component rendered on the learner’s device.',
    licence: 'MIT, as stated by the package.',
    links: [{ label: 'react.dev', url: 'https://react.dev/' }],
    where: 'Every screen.',
    evidence: 'node_modules/react/package.json, docs/DEPENDENCIES.md',
  },
  {
    id: 'three',
    name: 'three.js',
    pkg: 'three',
    version: '0.187.0',
    used: 'Draws the run on the home page in WebGL: the lit blocks, their shadows and the floor that reflects them. It is fetched only by a browser that has WebGL, after the page has painted.',
    licence: 'MIT, as stated by the package.',
    links: [{ label: 'threejs.org', url: 'https://threejs.org/' }],
    where: 'The simulation on the home page.',
    evidence: 'node_modules/three/package.json, apps/web/src/app/StageGL.ts',
  },
  {
    id: 'fonts',
    name: 'IBM Plex Sans and IBM Plex Mono',
    pkg: '@fontsource-variable/ibm-plex-sans',
    version: '5.3.0',
    used: 'The two typefaces Odyssey is set in, self-hosted through Fontsource so nothing is fetched from a third party.',
    licence: 'OFL-1.1 (SIL Open Font License), as stated by the packages.',
    links: [{ label: 'IBM Plex', url: 'https://github.com/IBM/plex' }],
    where: 'All text and all code.',
    evidence: 'node_modules/@fontsource-variable/ibm-plex-sans/package.json, @fontsource/ibm-plex-mono',
  },
  {
    id: 'font-archivo',
    name: 'Archivo',
    version: '5.3.1',
    used: 'The typeface of the interface and the headlines. Two latin subset files, taken from the Fontsource build of Archivo (@fontsource-variable/archivo), are kept in the repository and served from this site, so nothing is fetched from a third party.',
    licence: 'OFL-1.1 (SIL Open Font License). Copyright The Archivo Project Authors.',
    links: [{ label: 'Archivo', url: 'https://github.com/Omnibus-Type/Archivo' }],
    where: 'All interface text. Code stays in IBM Plex Mono.',
    evidence: 'apps/web/src/app/fonts/ARCHIVO-LICENSE.txt, apps/web/src/app/fonts.css',
  },
  {
    id: 'font-instrument-serif',
    name: 'Instrument Serif',
    version: '5.3.1',
    used: 'The italic used for a single word in a headline. One latin subset file, taken from the Fontsource build (@fontsource/instrument-serif), is kept in the repository and served from this site.',
    licence: 'OFL-1.1 (SIL Open Font License). Copyright The Instrument Serif Project Authors.',
    links: [{ label: 'Instrument Serif', url: 'https://github.com/Instrument/instrument-serif' }],
    where: 'The home page headline.',
    evidence: 'apps/web/src/app/fonts/INSTRUMENT-SERIF-LICENSE.txt, apps/web/src/app/fonts.css',
  },
];

/** The route a problem page's "Sources and credits" line opens. */
export function creditsRoute(id?: string): string {
  return id === undefined ? '#/credits' : `#/credits/${id}`;
}

const IDS: ReadonlySet<string> = new Set([...SOURCES, ...RUNTIMES].map((e) => e.id));

/** True when `id` is a section on the Credits page. Keeps a dead anchor out of a problem page. */
export function isCreditId(id: string): boolean {
  return IDS.has(id);
}
