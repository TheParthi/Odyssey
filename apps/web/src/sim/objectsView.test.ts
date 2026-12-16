import { describe, expect, it } from 'vitest';
import { recordObjects } from './objects.js';
import { objectsView } from './objectsView.js';
import { plainName, thingOf } from './things.js';

const SRC = `class Entry { constructor(id, amount) { this.id = id; this.amount = amount; } }
class Ledger {
  constructor() { this.txns = []; this.balances = new Map(); }
  post(who, n) { this.balances.set(who, (this.balances.get(who) ?? 0) + n); this.txns.push(new Entry('t' + (this.txns.length + 1), n)); }
}
class WalletService {
  constructor() { this.ledger = new Ledger(); }
  topUp(who, n) { this.ledger.post(who, n); return who + ' has ' + this.ledger.balances.get(who); }
}
function simulate(script) { const s = new WalletService(); return script.map((o) => s.topUp(o.user, o.amount)); }`;
const recorded = () => {
  const r = recordObjects(SRC, [{ op: 'topup', user: 'ana', amount: 500 }, { op: 'topup', user: 'ana', amount: 20 }]);
  if (r.kind !== 'ok') throw new Error(r.message);
  return r;
};

describe('a design at work, in words and things', () => {
  it('records what lists and maps hold, also when only a value inside one changes', () => {
    const ledgers = recorded().steps.flatMap((s) => s.changed.filter((o) => o.cls === 'Ledger'));
    expect(ledgers.at(0)?.inside).toEqual([]);
    expect(ledgers.at(-1)?.inside).toEqual([['txns', [['', 'Entry 3'], ['', 'Entry 4']]], ['balances', [['ana', '520']]]]);
  });
  it('says what changed inside an object, by name', () => {
    const { frames } = objectsView(recorded());
    const why = frames.map((f) => f.caption.why);
    // The balance is written first, and the entry is put in the list a step later.
    expect(why.filter((w) => w.startsWith('Ledger: '))).toEqual(['Ledger: balances now has ana: 500.', 'Ledger: transactions now has t1: 500.', 'Ledger: balances, ana is now 520.', 'Ledger: transactions now has t2: 20.']);
    expect(frames.map((f) => f.caption.what)).toContain('Wallet service answers: ana has 520.');
  });
  it('says in plain words what each thing is for, once', () => {
    const { frames } = objectsView(recorded());
    expect(frames.filter((f) => f.caption.why.startsWith('Think of the front desk'))).toHaveLength(1);
  });
  it('reads a class’s name as the thing it is', () => {
    expect(['WalletService', 'Ledger', 'Purse', 'DailyLimit', 'ParkingLot', 'Vehicle', 'EmailChannel', 'VendingMachine', 'IdleState', 'Pawn', 'Member', 'Booking'].map(thingOf)).toEqual(['desk', 'book', 'wallet', 'rules', 'building', 'car', 'bell', 'machine', 'light', 'piece', 'person', 'ticket']);
    expect(plainName('KYCTierRule')).toBe('KYC tier rule');
  });
});
