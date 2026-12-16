import { useEffect, useRef, useState, type ReactNode } from 'react';
import { IdeWorkspace, type ConsoleLine } from '../ide/IdeWorkspace.js';
import type { LanguageId } from '../ide/languages.js';
import type { CompilerMessage, SourceFile } from '../ide/runners/types.js';
import { IdeFooter } from './IdeToolbar.js';
import { PANEL_DEFAULT, TestPanel, Workbench, type PanelTab } from './TestPanel.js';

/**
 * The share a tab that IS the lesson takes when it opens (the simulation needs code, picture,
 * variables and the player at once). On a tablet the player's buttons wrap onto three rows, so
 * that tab needs more of the bench there. PANEL_MAX is the ceiling, the editor keeps its own floor
 * (TestPanel), and the learner's drag still wins.
 */
const TALL_PANEL = 58;
const TALL_PANEL_NARROW = 68;
import { ConsoleView, TestCaseForm } from './TestContent.js';
import type { Raw, RunSummary, TestField } from './types.js';
import { useBreakpoint } from './useMedia.js';
import { PANEL_EVENT } from './showStep.js';

/**
 * What the verdict line says instead of a score while the learner's code is still the starter.
 *
 * An untouched starter returns an empty answer, and an empty answer genuinely passes every test
 * whose correct answer is also empty: on Two Sum that was 34 of 45 before the judge was
 * rebalanced and 11 of 45 after it, and on 12 problems with very few possible inputs an empty
 * answer still passes more than half. Those are real tests really passing, so the judge is not
 * lying — but the number reads as progress the learner has not made, which is the one thing a
 * verdict must never do. The tests still ran and the panel still shows what they did; only the
 * headline score is withheld, and it is withheld with the reason in plain words.
 */
export const UNCHANGED_MESSAGE = "You haven't changed the starter yet";

/**
 * Whether the learner's files are byte-for-byte the problem's starter.
 *
 * Compared by name and content, order-independent, after trimming trailing whitespace on each
 * side: reformatting or an auto-trim on save is not a solution either. Any real edit — one added
 * character anywhere, a deleted line, a new file, a deleted file — makes this false, so the
 * learner is never told they have changed nothing when they have.
 */
export function isUntouchedStarter(files: ReadonlyArray<SourceFile>, starter: ReadonlyArray<SourceFile>): boolean {
  if (starter.length === 0 || files.length !== starter.length) return false;
  const byName = new Map(starter.map((f) => [f.name, f.content.trimEnd()]));
  return files.every((f) => byName.get(f.name) === f.content.trimEnd());
}

/** Real events a practice component reports to its problem page (steps, submissions). */
export type PracticeEvent =
  | { kind: 'edited' }
  | { kind: 'ran'; summary: RunSummary }
  | { kind: 'simulated' }
  | { kind: 'submitted'; summary: RunSummary; code: string; lang: string };

/**
 * The right pane every practice component uses inside the problem page: the IDE with one header
 * row and a filling editor, the quiet footer tools, and the test panel underneath (Test case,
 * the studio's own result tabs, Console). The studio keeps all running and judging.
 */
export function PracticeBench({
  language,
  files,
  onFilesChange,
  onLanguageChange,
  onRun,
  headerEnd,
  draftSaved,
  onReset,
  extraTools,
  notes,
  messages,
  summary,
  tab,
  onTab,
  fields,
  parse,
  customRaw,
  onCustomRaw,
  tabs,
  consoleLines,
  onClearConsole,
  canFormat = true,
  allowFiles = false,
  fixedFiles,
  newFile,
  reveal = 0,
  label = 'Your solution',
  moreTools,
  panelLabel,
  panelStatus,
  starter,
  caseExtra,
  foot,
  panelOnRun = false,
  noConsole = false,
}: {
  language: LanguageId;
  files: ReadonlyArray<SourceFile>;
  onFilesChange: (next: SourceFile[]) => void;
  onLanguageChange?: (l: LanguageId) => void;
  onRun: () => void;
  headerEnd?: ReactNode;
  draftSaved: boolean;
  onReset: () => void;
  extraTools?: ReactNode;
  notes?: ReactNode;
  messages?: ReadonlyArray<CompilerMessage>;
  summary: RunSummary | null;
  tab: string;
  onTab: (id: string) => void;
  /** Omit (with `customRaw`) when the studio has no editable test case (LLD scripts). */
  fields?: ReadonlyArray<TestField>;
  parse?: (raw: Raw) => { ok: true } | { ok: false; errors: ReadonlyArray<{ field: string; message: string }> };
  customRaw?: Raw;
  onCustomRaw?: (next: Raw) => void;
  tabs: ReadonlyArray<PanelTab>;
  consoleLines: ReadonlyArray<ConsoleLine>;
  onClearConsole: () => void;
  canFormat?: boolean;
  allowFiles?: boolean;
  fixedFiles?: ReadonlyArray<string>;
  newFile?: (name: string) => string;
  /** Bumped by the studio each time an action produces output: opens the panel (the sheet on a phone). */
  reveal?: number;
  /** The editor's accessible name. */
  label?: string;
  /** Less-used tools (Load the reference): inside the editor's "?" panel, not the toolbar. */
  moreTools?: ReactNode;
  /** The test panel's header name ("Tests" by default; "Output" where runs have no verdict). */
  panelLabel?: string;
  /** With no verdict: what the header says instead ("" for nothing). */
  panelStatus?: string;
  /**
   * The problem's untouched starter files for the current language. Given them, the panel refuses
   * to report a score while the learner's code still IS the starter (see UNCHANGED_MESSAGE).
   */
  starter?: ReadonlyArray<SourceFile>;
  /** Shown above the Test case fields (e.g. a picker that loads one of the problem's inputs). */
  caseExtra?: ReactNode;
  /** The left of a slim bar under the editor; the editor's small tools then move to its right. */
  foot?: ReactNode;
  /** No panel, not even its closed bar, until the first Run (or `reveal`) has something to show. */
  panelOnRun?: boolean;
  /** One of the studio's own tabs shows what the program prints. */
  noConsole?: boolean;
}) {
  const bp = useBreakpoint();
  const phone = bp === 'phone';
  const unchanged = starter !== undefined && isUntouchedStarter(files, starter);
  // Collapsed until the first Run: before that there is nothing to show (owner, 2026-12-09).
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(!panelOnRun);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [localRaw, setLocalRaw] = useState<Raw>(customRaw ?? {});
  const raw = onCustomRaw === undefined ? localRaw : (customRaw ?? {});
  const setRaw = onCustomRaw ?? setLocalRaw;
  const active = files[0]?.name ?? '';
  // On a phone, results arrive in the sheet: when an action switches the panel's tab (Run → Results),
  // the sheet opens so the learner sees what their press did. The first render does not open it.
  // Compared with the last value seen, not with "is this the first run": in development React runs
  // a mount effect twice, and a first-run flag let that second pass open the sheet over the problem.
  const seenReveal = useRef(reveal);
  useEffect(() => {
    if (seenReveal.current === reveal) return;
    seenReveal.current = reveal;
    setShown(true);
    if (phone) setSheetOpen(true);
    else setOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal]);

  const parsed = parse?.(raw);
  const errors = parsed !== undefined && !parsed.ok ? Object.fromEntries(parsed.errors.map((e) => [e.field, e.message])) : undefined;
  const allTabs: PanelTab[] = [
    ...(fields !== undefined && fields.length > 0
      ? [{ id: 'case', label: 'Test case', render: () => (
          <>
            {caseExtra}
            <TestCaseForm fields={fields} value={raw} onChange={setRaw} {...(errors === undefined ? {} : { errors })} />
          </>
        ) }]
      : []),
    ...tabs,
    ...(noConsole ? [] : [{ id: 'console', label: 'Console', render: () => <ConsoleView lines={consoleLines} onClear={onClearConsole} /> }]),
  ];
  const shownTab = allTabs.some((t) => t.id === tab) ? tab : (allTabs[0]?.id ?? '');
  const tall = allTabs.find((t) => t.id === shownTab)?.tall;
  // A step click ("Run", "Submit", "Show the failing test") opens the panel on that result.
  const latestTabs = useRef(allTabs);
  latestTabs.current = allTabs;
  useEffect(() => {
    const onPanel = (ev: Event) => {
      const want = (ev as CustomEvent<string>).detail;
      const ids = latestTabs.current.map((t) => t.id);
      setShown(true);
      onTab(ids.includes(want) ? want : ids.includes('results') ? 'results' : (ids[0] ?? ''));
      if (phone) setSheetOpen(true);
      else setOpen(true);
    };
    addEventListener(PANEL_EVENT, onPanel);
    return () => removeEventListener(PANEL_EVENT, onPanel);
  }, [onTab, phone]);
  const pick = (id: string) => {
    onTab(id);
    if (phone) setSheetOpen(true);
    else setOpen(true);
  };

  return (
    <Workbench
      sheet={phone}
      panelOpen={open}
      panelHeight={typeof tall === 'number' ? tall : tall === true ? (bp === 'desktop' ? TALL_PANEL : TALL_PANEL_NARROW) : PANEL_DEFAULT}
      editor={
        <IdeWorkspace
          compact
          files={files}
          onFilesChange={onFilesChange}
          language={language}
          {...(onLanguageChange === undefined ? {} : { onLanguageChange })}
          label={label}
          onRun={onRun}
          {...(messages === undefined ? {} : { messages })}
          headerEnd={headerEnd}
          {...(foot === undefined ? {} : { foot, toolsInFoot: bp === 'desktop' })}
          allowFiles={allowFiles}
          {...(fixedFiles === undefined ? {} : { fixedFiles })}
          {...(newFile === undefined ? {} : { newFile })}
          notes={
            <>
              {notes}
              <p>{draftSaved ? 'Your draft is kept in this browser as you type.' : 'This browser is not keeping your draft: copy your code before you leave.'}</p>
              {moreTools !== undefined && <div className="pbench__more">{moreTools}</div>}
            </>
          }
          actions={
            <IdeFooter
              variant="toolbar"
              files={files}
              activeFile={active}
              language={language}
              canFormat={canFormat}
              onFormatted={onFilesChange}
              onReset={onReset}
              draftSaved={draftSaved}
              {...(extraTools === undefined ? {} : { extra: extraTools })}
            />
          }
        />
      }
      panel={
        shown && <TestPanel
          tabs={allTabs}
          tab={shownTab}
          onTab={pick}
          summary={unchanged ? null : summary}
          open={phone ? sheetOpen : open}
          onOpenChange={phone ? setSheetOpen : setOpen}
          sheet={phone}
          slim={panelOnRun}
          {...(panelLabel === undefined ? {} : { label: panelLabel })}
          {...(unchanged ? { status: UNCHANGED_MESSAGE } : panelStatus === undefined ? {} : { status: panelStatus })}
        />
      }
    />
  );
}
