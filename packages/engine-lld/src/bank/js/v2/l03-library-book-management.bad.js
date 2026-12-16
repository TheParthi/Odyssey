// Planted bug: staff are given the student limit of 5 loans instead of 10.
// Library Book Management (lld-03), v2: requirement change "Students may hold 5 books, staff 10."
// A MembershipType carries the loan limit; Member asks its type. No type keeps the original limit of 2.
// Members ask for a book (ISBN) and receive a specific copy; loans last 14 days.

const LOAN_DAYS = 14;
const FINE_PER_DAY = 5;
const MAX_LOANS = 2;

class Book {
  constructor(isbn, title) {
    this.isbn = isbn;
    this.title = title;
  }
}

class Copy {
  constructor(id, book) {
    this.loan = null;
    this.id = id;
    this.book = book;
  }
}

class Loan {
  constructor(memberId, dueDay) {
    this.memberId = memberId;
    this.dueDay = dueDay;
  }
}

class MembershipType {
  constructor(name, maxLoans) {
    this.name = name;
    this.maxLoans = maxLoans;
  }
}

const TYPES = new Map([
  ['basic', new MembershipType('basic', MAX_LOANS)],
  ['student', new MembershipType('student', 5)],
  ['staff', new MembershipType('staff', 5)],
]);

class Member {
  constructor(id, type) {
    this.onLoan = new Set();
    this.id = id;
    this.type = type;
  }
  canBorrow() {
    return this.onLoan.size < this.type.maxLoans;
  }
}

class Catalog {
  constructor() {
    this.copies = new Map();
    this.byIsbn = new Map();
  }
  add(book, count) {
    const list = this.byIsbn.get(book.isbn) ?? [];
    for (let i = 0; i < count; i++) {
      const copy = new Copy(`${book.isbn}-${list.length + 1}`, book);
      list.push(copy);
      this.copies.set(copy.id, copy);
    }
    this.byIsbn.set(book.isbn, list);
  }
  firstAvailable(isbn) {
    const list = this.byIsbn.get(isbn);
    if (list === undefined) throw new Error(`No book with ISBN ${isbn}`);
    return list.find((c) => c.loan === null) ?? null;
  }
  copy(id) {
    const c = this.copies.get(id);
    if (c === undefined) throw new Error(`No copy ${id}`);
    return c;
  }
}

class Library {
  constructor() {
    this.catalog = new Catalog();
    this.members = new Map();
  }

  addBook(isbn, title, copies) {
    if (copies < 1) throw new Error('A book needs at least one copy');
    this.catalog.add(new Book(isbn, title), copies);
    return `added ${copies} × ${title}`;
  }
  join(id, typeName) {
    const type = TYPES.get(typeName ?? 'basic');
    if (type === undefined) throw new Error(`Unknown membership type ${typeName}`);
    this.members.set(id, new Member(id, type));
    return `member ${id}`;
  }
  borrow(memberId, isbn, day) {
    const member = this.member(memberId);
    if (!member.canBorrow()) return `refused: ${memberId} has ${member.type.maxLoans} loans`;
    const copy = this.catalog.firstAvailable(isbn);
    if (copy === null) return `refused: no copy of ${isbn} available`;
    copy.loan = new Loan(memberId, day + LOAN_DAYS);
    member.onLoan.add(copy.id);
    return `${memberId} borrowed ${copy.id}, due day ${day + LOAN_DAYS}`;
  }
  giveBack(copyId, day) {
    const copy = this.catalog.copy(copyId);
    const loan = copy.loan;
    if (loan === null) throw new Error(`Copy ${copyId} is not on loan`);
    const late = Math.max(0, day - loan.dueDay);
    copy.loan = null;
    this.member(loan.memberId).onLoan.delete(copyId);
    return late === 0 ? `${copyId} returned` : `${copyId} returned ${late} days late, fine ${late * FINE_PER_DAY}`;
  }
  member(id) {
    const m = this.members.get(id);
    if (m === undefined) throw new Error(`Unknown member ${id}`);
    return m;
  }
}

function simulate(script) {
  const lib = new Library();
  return script.map((o) => {
    switch (o.op) {
      case 'addBook':
        return lib.addBook(o.isbn, o.title, o.copies);
      case 'join':
        return lib.join(o.member, o.type);
      case 'borrow':
        return lib.borrow(o.member, o.isbn, o.day);
      case 'return':
        return lib.giveBack(o.copy, o.day);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
