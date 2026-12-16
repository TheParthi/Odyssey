import { sdBank } from '@odyssey/engine-sysdesign';
import { Button, StateMessage } from '@odyssey/ui';
import { parseSysChecklist, statusOf, type ImplementationRow, type RowStatus } from '../../../content/sysdesign-bank/catalogue.js';
// `?raw` returns the file's text (Vite and Vitest alike), so the catalogue is parsed from the source itself.
import checklistRaw from '../../../content/sysdesign-bank/source/system-design-checklist.transcribed.txt?raw';
import { BANK_KEYS } from '../../../app/bankKeys.js';
import { useBank } from '../../dsa/bank/bankStore.js';
import { SdBankView } from './SdBankView.js';
import { NotBuiltPage, SdProblemPage } from './SdProblemPage.js';
import './sdBank.css';

export type Problem = sdBank.BankProblem<never, never>;

/** The checklist, parsed once: 150 implementation rows and 18 interview prompts, in source order. */
export const SD_CATALOGUE = parseSysChecklist(checklistRaw);

const BUILT: ReadonlyMap<string, Problem> = new Map(sdBank.BANK.map((p) => [p.id, p]));

/** One catalogue row with the bank problem that implements it (if any) and its honest status. */
export interface SdEntry {
  readonly row: ImplementationRow;
  readonly problem: Problem | undefined;
  readonly status: RowStatus;
}

/** Every implementation row in the checklist's own order, so previous/next follow the list. */
export const SD_ENTRIES: ReadonlyArray<SdEntry> = SD_CATALOGUE.implementation.map((row) => {
  const problem = BUILT.get(row.id);
  return { row, problem, status: statusOf(row, problem !== undefined) };
});

/**
 * The System Design problem bank's route: `bank` for the catalogue, `problem-<id>` (the catalogue
 * row id, like `sd-001`) for one problem. `onNavigate('')` goes back to the System Design lessons;
 * the interview prompts open at `interview-<sdi-NN>`, which their own screen handles.
 */
export function SdBank({ route, onNavigate }: { route: string; onNavigate: (lessonId: string) => void }) {
  // The learner's own ticks and stars on this list. New on 2026-12-08: SD kept no marks before.
  const bank = useBank(BANK_KEYS.sd);
  const open = (id: string) => onNavigate(`problem-${id}`);
  if (route === 'bank') {
    return (
      <SdBankView entries={SD_ENTRIES} catalogue={SD_CATALOGUE} bank={bank} onNavigate={onNavigate} onLessons={() => onNavigate('')} />
    );
  }
  const id = route.replace(/^problem-/, '');
  const index = SD_ENTRIES.findIndex((e) => e.row.id === id);
  const entry = SD_ENTRIES[index];
  if (!route.startsWith('problem-') || entry === undefined) {
    return (
      <div className="sprob">
        <StateMessage
          kind="lost"
          heading={`There is no problem "${id}" in the System Design bank.`}
          next="Open the bank and search for it by title."
          action={<Button onClick={() => onNavigate('bank')}>Open the bank</Button>}
        />
      </div>
    );
  }
  const common = {
    prev: SD_ENTRIES[index - 1]?.row,
    next: SD_ENTRIES[index + 1]?.row,
    onOpen: open,
    onBack: () => onNavigate('bank'),
  };
  if (entry.problem === undefined) return <NotBuiltPage key={entry.row.id} entry={entry} {...common} />;
  return <SdProblemPage key={entry.row.id} entry={entry} problem={entry.problem} bank={bank} source={sdBank.SOURCE_TEXT[entry.row.id]} {...common} />;
}
