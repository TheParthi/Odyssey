import { lldCredit, t, type LldProblem } from '../types.js';

export type LibraryOp =
  | { readonly op: 'addBook'; readonly isbn: string; readonly title: string; readonly copies: number }
  | { readonly op: 'join'; readonly member: string }
  | { readonly op: 'borrow'; readonly member: string; readonly isbn: string; readonly day: number }
  | { readonly op: 'return'; readonly copy: string; readonly day: number };

const LOAN_DAYS = 14;
const FINE_PER_DAY = 5;
const MAX_LOANS = 2;

class Book {
  constructor(readonly isbn: string, readonly title: string) {}
}

class Copy {
  loan: Loan | null = null;
  constructor(readonly id: string, readonly book: Book) {}
}

class Loan {
  constructor(readonly memberId: string, readonly dueDay: number) {}
}

class Member {
  readonly onLoan = new Set<string>();
  constructor(readonly id: string) {}
  canBorrow(): boolean {
    return this.onLoan.size < MAX_LOANS;
  }
}

class Catalog {
  private readonly copies = new Map<string, Copy>();
  private readonly byIsbn = new Map<string, Copy[]>();
  add(book: Book, count: number): void {
    const list = this.byIsbn.get(book.isbn) ?? [];
    for (let i = 0; i < count; i++) {
      const copy = new Copy(`${book.isbn}-${String(list.length + 1)}`, book);
      list.push(copy);
      this.copies.set(copy.id, copy);
    }
    this.byIsbn.set(book.isbn, list);
  }
  firstAvailable(isbn: string): Copy | null {
    const list = this.byIsbn.get(isbn);
    if (list === undefined) throw new Error(`No book with ISBN ${isbn}`);
    return list.find((c) => c.loan === null) ?? null;
  }
  copy(id: string): Copy {
    const c = this.copies.get(id);
    if (c === undefined) throw new Error(`No copy ${id}`);
    return c;
  }
}

class Library {
  private readonly catalog = new Catalog();
  private readonly members = new Map<string, Member>();

  addBook(isbn: string, title: string, copies: number): string {
    if (copies < 1) throw new Error('A book needs at least one copy');
    this.catalog.add(new Book(isbn, title), copies);
    return `added ${String(copies)} × ${title}`;
  }
  join(id: string): string {
    this.members.set(id, new Member(id));
    return `member ${id}`;
  }
  borrow(memberId: string, isbn: string, day: number): string {
    const member = this.member(memberId);
    if (!member.canBorrow()) return `refused: ${memberId} has ${String(MAX_LOANS)} loans`;
    const copy = this.catalog.firstAvailable(isbn);
    if (copy === null) return `refused: no copy of ${isbn} available`;
    copy.loan = new Loan(memberId, day + LOAN_DAYS);
    member.onLoan.add(copy.id);
    return `${memberId} borrowed ${copy.id}, due day ${String(day + LOAN_DAYS)}`;
  }
  giveBack(copyId: string, day: number): string {
    const copy = this.catalog.copy(copyId);
    const loan = copy.loan;
    if (loan === null) throw new Error(`Copy ${copyId} is not on loan`);
    const late = Math.max(0, day - loan.dueDay);
    copy.loan = null;
    this.member(loan.memberId).onLoan.delete(copyId);
    return late === 0 ? `${copyId} returned` : `${copyId} returned ${String(late)} days late, fine ${String(late * FINE_PER_DAY)}`;
  }
  private member(id: string): Member {
    const m = this.members.get(id);
    if (m === undefined) throw new Error(`Unknown member ${id}`);
    return m;
  }
}

function simulate(ops: ReadonlyArray<LibraryOp>): string[] {
  const lib = new Library();
  return ops.map((o) => {
    switch (o.op) {
      case 'addBook':
        return lib.addBook(o.isbn, o.title, o.copies);
      case 'join':
        return lib.join(o.member);
      case 'borrow':
        return lib.borrow(o.member, o.isbn, o.day);
      case 'return':
        return lib.giveBack(o.copy, o.day);
    }
  });
}

const source = { number: 3, title: 'Library Book Management', level: 'Beginner', origin: 'owner-brief' } as const;
const setup: ReadonlyArray<LibraryOp> = [
  { op: 'addBook', isbn: 'B1', title: 'Dune', copies: 1 },
  { op: 'join', member: 'ana' },
  { op: 'join', member: 'raj' },
];

export const l03: LldProblem<ReadonlyArray<LibraryOp>, string[]> = {
  id: 'lld-03',
  source,
  credit: lldCredit(source, [
    { label: 'techinterview.org — LLD library system', url: 'https://www.techinterview.org/post/3233466169/lld-library-system/' },
    { label: 'awesome-low-level-design — Library Management System', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/library-management-system.md' },
  ]),
  statement:
    'Design a small library system: librarians add books with one or more physical copies, members borrow a copy for 14 days with a limit on how many they may hold, and returns after the due day are fined per day late.',
  functional: ['Add a book (ISBN, title) with N copies.', 'Register members.', 'Borrow: give the member any available copy, respecting the loan limit.', 'Return: free the copy and compute a late fine.'],
  nonFunctional: ['A copy is never lent to two people at once.', 'Loan rules (days, limit, fine) are easy to find and change.'],
  clarifying: [
    { question: 'Book or copy?', assumption: 'Members ask for a book (ISBN); they receive a specific copy.' },
    { question: 'Rules?', assumption: '14 days, at most 2 loans per member, fine 5 per day late.' },
    { question: 'Reservations?', assumption: 'Not in this version (see requirement changes).' },
  ],
  entities: [
    { name: 'Library', responsibility: 'Applies loan rules across members and the catalogue.' },
    { name: 'Catalog', responsibility: 'Stores books and copies; finds an available copy.' },
    { name: 'Book', responsibility: 'Bibliographic identity: ISBN and title.' },
    { name: 'Copy', responsibility: 'One physical item and its current loan.' },
    { name: 'Loan', responsibility: 'Who holds a copy and when it is due.' },
    { name: 'Member', responsibility: 'A borrower and the copies they hold.' },
  ],
  relationships: [
    { from: 'Library', to: 'Catalog', kind: 'composition', multiplicity: '1 → 1', why: 'The catalogue is part of the library.' },
    { from: 'Library', to: 'Member', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Members are registered with the library.' },
    { from: 'Catalog', to: 'Copy', kind: 'composition', multiplicity: '1 → 0..*', why: 'Copies are created when a book is added.' },
    { from: 'Copy', to: 'Book', kind: 'association', multiplicity: '0..* → 1', why: 'Many copies share one bibliographic record.' },
    { from: 'Copy', to: 'Loan', kind: 'composition', multiplicity: '1 → 0..1', why: 'A copy has at most one active loan.' },
  ],
  model: {
    types: [
      t('lib', 'Library', 'class', ['addBook:lending', 'join:lending', 'borrow:lending', 'giveBack:lending'], [['catalog', 'cat'], ['members', 'mem']]),
      t('cat', 'Catalog', 'class', ['add:catalogue', 'firstAvailable:catalogue', 'copy:catalogue'], [['copies', 'copy']]),
      t('book', 'Book', 'class', ['isbn:identity']),
      t('copy', 'Copy', 'class', ['loan:identity'], [['book', 'book'], ['loan', 'loan']]),
      t('loan', 'Loan', 'class', ['dueDay:lending']),
      t('mem', 'Member', 'class', ['canBorrow:lending']),
    ],
  },
  patterns: [
    { name: 'Separation of type and instance (Book vs Copy)', where: 'Book and Copy', why: 'Availability belongs to a physical copy, identity to the book; mixing them makes “2 copies” impossible to express.' },
    { name: 'Repository', where: 'Catalog', why: 'Lookup and storage of copies sit behind one class, so a database can replace the maps later.' },
  ],
  simulate,
  code: [
    { src: 'const MAX_LOANS = 2;', what: 'Loan rules as named constants.', why: 'Rules change; one place to change them.', how: 'Used by Member.canBorrow and in messages.' },
    { src: 'loan: Loan | null = null;', what: 'A copy holds its current loan or nothing.', why: 'Makes “lent to two people” unrepresentable.', how: 'borrow sets it; return clears it.' },
    { src: "return list.find((c) => c.loan === null) ?? null;", what: 'Any free copy will do.', why: 'Members ask for a title, not a specific copy.', how: 'Returns null when every copy is out.' },
    { src: 'if (!member.canBorrow()) return `refused: ${memberId} has ${String(MAX_LOANS)} loans`;', what: 'The limit is checked before looking for a copy.', why: 'A member at the limit should get that reason, not “none available”.', how: 'Member knows its own loan count.' },
    { src: 'const late = Math.max(0, day - loan.dueDay);', what: 'Days late, never negative.', why: 'Early returns are not credits.', how: 'Fine = late × FINE_PER_DAY.' },
  ],
  sample: [...setup, { op: 'borrow', member: 'ana', isbn: 'B1', day: 1 }, { op: 'return', copy: 'B1-1', day: 18 }],
  cases: [
    { name: 'borrow and return late', kind: 'example', input: [...setup, { op: 'borrow', member: 'ana', isbn: 'B1', day: 1 }, { op: 'return', copy: 'B1-1', day: 18 }], expected: ['added 1 × Dune', 'member ana', 'member raj', 'ana borrowed B1-1, due day 15', 'B1-1 returned 3 days late, fine 15'], why: 'Due day and fine arithmetic.' },
    { name: 'returned on the due day', kind: 'edge', input: [...setup, { op: 'borrow', member: 'ana', isbn: 'B1', day: 1 }, { op: 'return', copy: 'B1-1', day: 15 }], expected: ['added 1 × Dune', 'member ana', 'member raj', 'ana borrowed B1-1, due day 15', 'B1-1 returned'], why: 'On the due day is not late.' },
    { name: 'no copy, then available after return', kind: 'failure', input: [...setup, { op: 'borrow', member: 'ana', isbn: 'B1', day: 1 }, { op: 'borrow', member: 'raj', isbn: 'B1', day: 2 }, { op: 'return', copy: 'B1-1', day: 3 }, { op: 'borrow', member: 'raj', isbn: 'B1', day: 3 }], expected: ['added 1 × Dune', 'member ana', 'member raj', 'ana borrowed B1-1, due day 15', 'refused: no copy of B1 available', 'B1-1 returned', 'raj borrowed B1-1, due day 17'], why: 'A copy is never double-lent.' },
    { name: 'loan limit', kind: 'failure', input: [{ op: 'addBook', isbn: 'B2', title: 'Emma', copies: 3 }, { op: 'join', member: 'ana' }, { op: 'borrow', member: 'ana', isbn: 'B2', day: 1 }, { op: 'borrow', member: 'ana', isbn: 'B2', day: 1 }, { op: 'borrow', member: 'ana', isbn: 'B2', day: 1 }], expected: ['added 3 × Emma', 'member ana', 'ana borrowed B2-1, due day 15', 'ana borrowed B2-2, due day 15', 'refused: ana has 2 loans'], why: 'The limit applies even when copies remain.' },
  ],
  invalid: [
    { name: 'return a copy that is in', input: [...setup, { op: 'return', copy: 'B1-1', day: 2 }], error: 'not on loan', why: 'Returns must match a loan.' },
    { name: 'unknown member', input: [...setup, { op: 'borrow', member: 'zed', isbn: 'B1', day: 1 }], error: 'Unknown member', why: 'Only registered members borrow.' },
    { name: 'unknown ISBN', input: [...setup, { op: 'borrow', member: 'ana', isbn: 'X', day: 1 }], error: 'No book with ISBN', why: 'Requests must name a catalogued book.' },
  ],
  edgeCases: ['Return on the due day.', 'Member at the loan limit while copies remain.', 'Book with several copies, all out.', 'Return of a copy that is not lent.'],
  extensions: ['Reservations queue per book.', 'Renewals when nobody is waiting.', 'Different limits for member types.'],
  alternatives: [
    { name: 'A count of available copies on Book', tradeoff: 'Simpler; cannot say which physical copy someone has.' },
    { name: 'Loans as a separate table only', tradeoff: 'Good for history; availability needs a query each time.' },
  ],
  tradeoffs: [
    { decision: 'Loan location', chose: 'Current loan on the Copy', gaveUp: 'Loan history (add a log if needed).' },
    { decision: 'Rules', chose: 'Constants', gaveUp: 'Per-member policies (a requirement change).' },
  ],
  hints: ['Is “Dune” one object or two when the library owns two of it?', 'Where should “who has this copy” live so that two people can never have it?', 'Book for identity, Copy for availability, Loan on the Copy; the Library enforces limits.'],
  rubric: [
    { dimension: 'Modelling', weak: 'Book = copy.', solid: 'Book and Copy.', strong: 'Book, Copy and Loan with clear ownership.' },
    { dimension: 'Rules', weak: 'Magic numbers.', solid: 'Constants.', strong: 'Rules isolated so policies can vary.' },
    { dimension: 'Invariants', weak: 'Double lending possible.', solid: 'Checks.', strong: 'Unrepresentable by structure.' },
    { dimension: 'Messages', weak: 'Generic failure.', solid: 'Reasons.', strong: 'The most useful reason first (limit before availability).' },
  ],
  requirementChanges: [
    { change: 'Members can reserve a book when no copy is free.', impact: 'Returns must check a queue before freeing the copy.', response: 'A Reservation queue per ISBN; giveBack hands the copy to the first reservation (held for 3 days).' },
    { change: 'Students may hold 5 books, staff 10.', impact: 'MAX_LOANS becomes per member.', response: 'A MembershipType with its own limit and loan days; Member asks its type.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Borrowed on day 4, returned on day 20. Fine?', options: ['0', '5', '10'], answer: 2, why: 'Due day 18; 2 days late × 5 = 10.' },
    { competency: 'conceptual', prompt: 'Why have both Book and Copy?', answer: 'A title can have several physical copies; availability and loans belong to a copy, identity to the book.', why: 'Type vs instance.' },
  ],
};
