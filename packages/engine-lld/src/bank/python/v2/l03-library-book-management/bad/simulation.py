# Planted bug: staff are given the student limit of 5 loans instead of 10.
# Library Book Management (lld-03): the reference design in Python.
# Members ask for a book (ISBN) and receive a specific copy; loans last 14 days.
from dataclasses import dataclass, field

LOAN_DAYS = 14
FINE_PER_DAY = 5
MAX_LOANS = 2


@dataclass(frozen=True)
class MembershipType:
    """A kind of membership, with the number of loans it allows."""

    name: str
    max_loans: int


TYPES = {t.name: t for t in (MembershipType("basic", MAX_LOANS), MembershipType("student", 5), MembershipType("staff", 5))}


@dataclass
class Book:
    isbn: str
    title: str


class Copy:
    def __init__(self, id, book):
        self.loan = None
        self.id = id
        self.book = book


@dataclass
class Loan:
    member_id: str
    due_day: int


@dataclass
class Member:
    id: str
    type: MembershipType
    on_loan: set = field(default_factory=set)

    def can_borrow(self):
        return len(self.on_loan) < self.type.max_loans


class Catalog:
    def __init__(self):
        self.copies = {}
        self.by_isbn = {}

    def add(self, book, count):
        lst = self.by_isbn.get(book.isbn, [])
        for _ in range(count):
            copy = Copy(f"{book.isbn}-{len(lst) + 1}", book)
            lst.append(copy)
            self.copies[copy.id] = copy
        self.by_isbn[book.isbn] = lst

    def first_available(self, isbn):
        lst = self.by_isbn.get(isbn)
        if lst is None:
            raise ValueError(f"No book with ISBN {isbn}")
        return next((c for c in lst if c.loan is None), None)

    def copy(self, id):
        c = self.copies.get(id)
        if c is None:
            raise ValueError(f"No copy {id}")
        return c


class Library:
    def __init__(self):
        self.catalog = Catalog()
        self.members = {}

    def add_book(self, isbn, title, copies):
        if copies < 1:
            raise ValueError("A book needs at least one copy")
        self.catalog.add(Book(isbn, title), copies)
        return f"added {copies} × {title}"

    def join(self, id, type_name="basic"):
        type = TYPES.get(type_name)
        if type is None:
            raise ValueError(f"Unknown membership type {type_name}")
        self.members[id] = Member(id, type)
        return f"member {id}"

    def borrow(self, member_id, isbn, day):
        member = self.member(member_id)
        if not member.can_borrow():
            return f"refused: {member_id} has {member.type.max_loans} loans"
        copy = self.catalog.first_available(isbn)
        if copy is None:
            return f"refused: no copy of {isbn} available"
        copy.loan = Loan(member_id, day + LOAN_DAYS)
        member.on_loan.add(copy.id)
        return f"{member_id} borrowed {copy.id}, due day {day + LOAN_DAYS}"

    def give_back(self, copy_id, day):
        copy = self.catalog.copy(copy_id)
        loan = copy.loan
        if loan is None:
            raise ValueError(f"Copy {copy_id} is not on loan")
        late = max(0, day - loan.due_day)
        copy.loan = None
        self.member(loan.member_id).on_loan.discard(copy_id)
        if late == 0:
            return f"{copy_id} returned"
        return f"{copy_id} returned {late} days late, fine {late * FINE_PER_DAY}"

    def member(self, id):
        m = self.members.get(id)
        if m is None:
            raise ValueError(f"Unknown member {id}")
        return m


def simulate(script):
    lib = Library()
    out = []
    for o in script:
        op = o["op"]
        if op == "addBook":
            out.append(lib.add_book(o["isbn"], o["title"], o["copies"]))
        elif op == "join":
            out.append(lib.join(o["member"], o["type"] if o.get("type") is not None else "basic"))
        elif op == "borrow":
            out.append(lib.borrow(o["member"], o["isbn"], o["day"]))
        elif op == "return":
            out.append(lib.give_back(o["copy"], o["day"]))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
