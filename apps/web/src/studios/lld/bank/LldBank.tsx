import { lldBank } from '@odyssey/engine-lld';
import { Button, StateMessage } from '@odyssey/ui';
import { BANK_KEYS } from '../../../app/bankKeys.js';
import { useBank } from '../../dsa/bank/bankStore.js';
import { LldBankView } from './LldBankView.js';
import { LldProblemPage } from './LldProblemPage.js';
import './lldBank.css';

/** The bank in catalogue order (by `source.number`), so previous/next follow the list. */
export const LLD_PROBLEMS = [...lldBank.LLD_BANK].sort((a, b) => a.source.number - b.source.number);

/**
 * The Low-Level Design problem bank's route: `bank` for the list, `problem-<id>` (id like
 * `lld-01`) for one problem. `onNavigate('')` goes back to the LLD lessons.
 */
export function LldBank({ route, onNavigate }: { route: string; onNavigate: (lessonId: string) => void }) {
  const bank = useBank(BANK_KEYS.lld);
  const open = (id: string) => onNavigate(`problem-${id}`);
  if (route === 'bank') {
    return <LldBankView problems={LLD_PROBLEMS} bank={bank} onOpen={onNavigate} onLessons={() => onNavigate('')} />;
  }
  const id = route.replace(/^problem-/, '');
  const index = LLD_PROBLEMS.findIndex((p) => p.id === id);
  const problem = LLD_PROBLEMS[index];
  if (problem === undefined) {
    return (
      <StateMessage
        kind="lost"
        heading={`There is no problem "${id}" in the Low-Level Design bank.`}
        next="Open the bank and search for it by title."
        action={<Button onClick={() => onNavigate('bank')}>Open the bank</Button>}
      />
    );
  }
  return (
    <LldProblemPage
      key={problem.id}
      problem={problem}
      source={lldBank.LLD_SOURCE_TEXT[problem.id]}
      prev={LLD_PROBLEMS[index - 1]}
      next={LLD_PROBLEMS[index + 1]}
      onOpen={open}
      onBack={() => onNavigate('bank')}
      bank={bank}
    />
  );
}
