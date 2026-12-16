import { BANK_KEYS } from '../../../app/bankKeys.js';
import { StateMessage, Button } from '@odyssey/ui';
import { SQL_CATALOGUE } from '../../../content/sql-bank/catalogue.generated.js';
import { useBank } from '../../dsa/bank/bankStore.js';
import { SqlBankView } from './SqlBankView.js';
import { SqlProblemPage } from './SqlProblemPage.js';
import { ExtraProblemPage } from './ExtraProblemPage.js';
import { EXTRAS } from './status.js';
import '../../dsa/bank/bank.css';
import './sqlbank.css';

export const SQL_BANK_KEY = BANK_KEYS.sql;

/**
 * The SQL problem bank's route: `bank` for the list, `problem-<catalogue id>` for one problem,
 * `problem-extra-<problem id>` for a workspace that is not a checklist row (`p.extra`).
 * The marks are kept under their own key, apart from the DSA bank's.
 */
export function SqlBank({ route, onNavigate }: { route: string; onNavigate: (id: string) => void }) {
  const bank = useBank(SQL_BANK_KEY);
  const open = (id: string) => onNavigate(`problem-${id}`);
  if (route === 'bank') {
    return <SqlBankView catalogue={SQL_CATALOGUE} bank={bank} onOpen={open} onLessons={() => onNavigate('')} onLesson={onNavigate} />;
  }
  const id = route.slice('problem-'.length);
  const extra = id.startsWith('extra-') ? EXTRAS.find((p) => `extra-${p.id}` === id) : undefined;
  if (extra !== undefined)
    return <ExtraProblemPage p={extra} row={SQL_CATALOGUE.find((e) => e.id === extra.extra.row)} bank={bank} onOpen={open} onBack={() => onNavigate('bank')} />;
  const entry = SQL_CATALOGUE.find((e) => e.id === id);
  if (entry === undefined) {
    return (
      <StateMessage kind="empty" heading="There is no SQL problem with that address." next="It may have been typed by hand, or come from another build.">
        <Button onClick={() => onNavigate('bank')}>Open the SQL problem bank</Button>
      </StateMessage>
    );
  }
  return <SqlProblemPage entry={entry} catalogue={SQL_CATALOGUE} bank={bank} onOpen={open} onBack={() => onNavigate('bank')} />;
}
