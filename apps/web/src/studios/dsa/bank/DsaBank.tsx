import { StateMessage, Button } from '@odyssey/ui';
import { Suspense, lazy, useState } from 'react';
import { CATALOGUE } from '../../../content/dsa-bank/catalogue.generated.js';
import { ListLoading } from '../../../app/lists/ListPage.js';
import { BankView } from './BankView.js';
import { ProblemPage } from './ProblemPage.js';
import { useBank } from './bankStore.js';
import './bank.css';

/** The Odyssey Sheet carries ~330 KB of JSON, so it is its own chunk, loaded on `#/dsa/sheet` only. */
const SheetView = lazy(() => import('./SheetView.js').then((m) => ({ default: m.SheetView })));

/**
 * The problem bank's route: `#/dsa/bank` for the list, `#/dsa/sheet` for the Odyssey Sheet,
 * `#/dsa/problem-<id>` for one problem.
 *
 * Its own chunk, loaded only when a learner opens it: the catalogue is ~600 KB of text before
 * compression, and a learner reading lesson 1 should not download it.
 */
export function DsaBank({ route, onNavigate }: { route: string; onNavigate: (lessonId: string) => void }) {
  const bank = useBank();
  // Whether the learner reached the problem pages from the sheet, so a problem page can offer the
  // way back to it. Held for this visit only: a reload or a fresh link starts without it.
  const [fromSheet, setFromSheet] = useState(false);
  const open = (id: string) => onNavigate(`problem-${id}`);
  if (route === 'bank') {
    return <BankView catalogue={CATALOGUE} bank={bank} onOpen={(id) => {
      setFromSheet(false);
      open(id);
    }} onLessons={() => onNavigate('')} onSheet={() => onNavigate('sheet')} />;
  }
  if (route === 'sheet') {
    return (
      <Suspense fallback={<ListLoading title="Odyssey Sheet" />}>
        <SheetView bank={bank} onOpen={(id) => {
          setFromSheet(true);
          open(id);
        }} onBank={() => onNavigate('bank')} />
      </Suspense>
    );
  }
  const id = route.replace(/^problem-/, '');
  const entry = CATALOGUE.find((e) => e.id === id);
  if (entry === undefined) {
    return (
      <StateMessage kind="lost" heading={`There is no problem "${id}" in the bank.`} next="Open the bank and search for it by title." action={<Button onClick={() => onNavigate('bank')}>Open the bank</Button>} />
    );
  }
  return <ProblemPage key={entry.id} entry={entry} catalogue={CATALOGUE} bank={bank} onOpen={open} onBack={() => onNavigate('bank')} onSheet={fromSheet ? () => onNavigate('sheet') : undefined} />;
}

