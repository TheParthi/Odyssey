import { AUTHOR, type Project } from './project-types.js';

/**
 * M10 project 3 — a REST API for the library, as a request handler.
 *
 * What the learner builds is `handle(request)`, and `@odyssey/engine-http` runs it against
 * sequences of real requests and holds the result to HTTP's rules: a status code in range,
 * `204` with nothing in it, a body that is data. State persists across a sequence because the
 * whole sequence runs inside one interpreter run, so POST-then-GET means what it means.
 *
 * What it is **not** is a web server. There is no socket, no port and no HTTP parser anywhere
 * in Odyssey, the workspace says so on the page, and part 11 — deployment — is marked
 * not-implementable rather than simulated. The part of an API that carries the thinking is the
 * handler, and that part is real here.
 *
 * The change request is paging, chosen because it lands on both recorded decisions at once:
 * `offset` is meaningless without a dependable order, and both D1 (who assigns ids) and D2
 * (what the store is) decide whether such an order exists.
 */
const STEP_1 = `books = []

def handle(request):
    `;

const STEP_2 = `books = []
next_id = 1

def handle(request):
    method = request["method"]
    if method == "GET":
        return {"status": 200, "body": {"books": books}}
    `;

const STEP_3 = `books = []
next_id = 1

def handle(request):
    method = request["method"]
    parts = request["path"].split("/")
    if len(parts) == 2:
        if method == "GET":
            return {"status": 200, "body": {"books": books}}
        if method == "POST":
            book = {"id": next_id, "title": request["body"]["title"]}
            books.append(book)
            next_id = next_id + 1
            return {"status": 201, "body": book}
    `;

const STEP_4 = `books = []
next_id = 1

def find(book_id):
    for b in books:
        if b["id"] == book_id:
            return b
    return None

def handle(request):
    method = request["method"]
    parts = request["path"].split("/")
    if len(parts) == 2:
        if method == "GET":
            return {"status": 200, "body": {"books": books}}
        if method == "POST":
            book = {"id": next_id, "title": request["body"]["title"]}
            books.append(book)
            next_id = next_id + 1
            return {"status": 201, "body": book}
    book = find(int(parts[2]))
    if book == None:
        return {"status": 404, "body": {"error": "not found"}}
    if method == "GET":
        return {"status": 200, "body": {"book": book}}
    `;

const STEP_5 = `books = []
next_id = 1

def find(book_id):
    for b in books:
        if b["id"] == book_id:
            return b
    return None

def handle(request):
    method = request["method"]
    parts = request["path"].split("/")
    if len(parts) == 2:
        if method == "GET":
            return {"status": 200, "body": {"books": books}}
        if method == "POST":
            book = {"id": next_id, "title": request["body"]["title"]}
            books.append(book)
            next_id = next_id + 1
            return {"status": 201, "body": book}
    book = find(int(parts[2]))
    if book == None:
        return {"status": 404, "body": {"error": "not found"}}
    if method == "GET":
        return {"status": 200, "body": {"book": book}}
    if method == "DELETE":
        books.remove(book)
        return {"status": 204}
    `;

export const libraryApi: Project = {
  id: 'proj-03-api',
  number: 3,
  title: 'A REST API for the library',
  summary:
    'Write the request handler behind a library API: routes, status codes, validation, deletion — then page the collection without breaking the clients you already have.',
  dependsOn: 'Git and Tools: HTTP and APIs',
  engine: 'http',
  provenance: AUTHOR,
  parts: [
    {
      n: 1,
      title: 'Requirements',
      status: 'implemented',
      body: 'A client application needs to list books, add one, fetch one, and remove one. Four sentences, and almost everything that matters is missing from them: what happens when the book is not there, what happens when the title is empty, what a client may send, and what the collection\'s order is. Write down what you decide. The change request in part 9 depends on one of those answers more than you will expect.',
    },
    {
      n: 2,
      title: 'Non-functional requirements',
      status: 'implemented',
      body: 'One small collection, a handful of clients, no authentication in this project — Git and Tools covers authentication as its own subject and conflating the two is how both get learned badly. What the API **does** owe its clients is **honest status codes**: a client cannot tell "this book does not exist" from "something went wrong" unless you say which it was, and a 200 that means neither is worse than either.',
    },
    {
      n: 3,
      title: 'Architecture',
      status: 'implemented',
      body: 'One handler, dispatching on method and path. That is small enough that the only real architectural question is decision D1: who decides a book\'s id. Record it before milestone 2, because that is where you will be tempted to decide it by accident.',
    },
    {
      n: 4,
      title: 'Data model',
      status: 'implemented',
      body: 'A book has an id and a title. The question the requirements cannot answer is decision D2: what the collection *is* — a list in the order things arrived, or a dictionary keyed by id. Both work for the first four milestones. Only one of them makes part 9 easy, and you will not be told which.',
    },
    {
      n: 5,
      title: 'API contract',
      status: 'implemented',
      body: 'Your handler receives a dictionary with `"method"`, `"path"`, `"query"` and `"body"`, and returns a dictionary with `"status"` and, where there is something to send, `"body"`. Those names are the contract and the engine holds you to them — along with HTTP\'s own rules, which is why a `204` carrying a body is refused rather than quietly sent.',
    },
    {
      n: 6,
      title: 'Milestones',
      status: 'implemented',
      body: 'Five slices: list, create, fetch one, delete, and the error cases. Each is a sequence of real requests against your handler, and each sequence keeps its state, so "create it then read it back" is one test rather than two unrelated ones.',
    },
    {
      n: 7,
      title: 'Tests',
      status: 'implemented',
      body: 'Each case sends requests to **your** handler and compares the status and the body that came back. Where a requirement fixes only part of a body, only that part is compared — an extra field you chose to send is not a failure. Nothing looks at your source text.',
    },
    {
      n: 8,
      title: 'Debugging scenario',
      status: 'implemented',
      body: 'A handler that is already deployed and is lying to its clients with a 200. The symptom arrives as a front-end bug report, which is how this defect always arrives.',
    },
    {
      n: 9,
      title: 'Change request',
      status: 'implemented',
      body: 'The collection grew and the client wants a page of it. Paging is the single most common way an API\'s unstated assumptions become visible, and it presses directly on both decisions you recorded.',
    },
    {
      n: 10,
      title: 'Quality review',
      status: 'implemented',
      body: 'A checklist against the handler you actually wrote, answered honestly rather than scored.',
    },
    {
      n: 11,
      title: 'Deployment',
      status: 'not-implementable',
      body: 'The twelve-part structure ends with running this behind a real server, on a real port, with a real client talking to it.',
      absent:
        'Odyssey has no socket, no port, no process and no HTTP transport — Odyssey runs your handler and enforces HTTP\'s rules, and that is all it claims. The Git and Tools material on serving and deployment is not written yet. A simulated server would be the one thing this product may not do: a claim that something ran when it did not.',
    },
    {
      n: 12,
      title: 'Extensions',
      status: 'implemented',
      body: 'PUT to replace a book; PATCH to change only the title; conditional requests; a members resource and loans between the two. Open-ended and unmarked.',
    },
  ],
  milestones: [
    {
      id: 'm1',
      engine: 'http',
      title: 'List the collection',
      goal: '`GET /books` answers 200 with `{"books": [...]}`. The collection starts empty, and an empty collection is not an error.',
      starter: STEP_1,
      cases: [
        {
          name: 'an empty collection is 200 with an empty list',
          requests: [{ method: 'GET', path: '/books' }],
          expect: [{ status: 200, body: { books: [] } }],
        },
      ],
      hints: [
        'Return a dictionary: `{"status": 200, "body": {"books": books}}`.',
        'Nothing found is still a successful answer. 404 is for a resource that does not exist, not for a collection that happens to be empty.',
      ],
    },
    {
      id: 'm2',
      engine: 'http',
      title: 'Create a book',
      goal: '`POST /books` with `{"title": "..."}` answers 201 with the created book — `{"id": n, "title": "..."}` — and the book then appears in `GET /books`. Ids start at 1 and increase.',
      starter: STEP_2,
      cases: [
        {
          name: 'creating answers 201 with the new book, and listing shows it',
          requests: [
            { method: 'POST', path: '/books', body: { title: 'Dune' } },
            { method: 'GET', path: '/books' },
          ],
          expect: [
            { status: 201, body: { id: 1, title: 'Dune' } },
            { status: 200, body: { books: [{ id: 1, title: 'Dune' }] } },
          ],
        },
        {
          name: 'two books get different ids, in the order they arrived',
          requests: [
            { method: 'POST', path: '/books', body: { title: 'A' } },
            { method: 'POST', path: '/books', body: { title: 'B' } },
            { method: 'GET', path: '/books' },
          ],
          expect: [
            { status: 201, bodyHas: { id: 1 } },
            { status: 201, bodyHas: { id: 2 } },
            { status: 200, body: { books: [{ id: 1, title: 'A' }, { id: 2, title: 'B' }] } },
          ],
        },
      ],
      hints: [
        '201 rather than 200: the response is reporting that something now exists which did not.',
        'The request body is `request["body"]`, and the title inside it is `request["body"]["title"]`.',
        'Keep a counter beside the list. Assigning to it inside the handler updates the one outside — Ody looks up the chain of scopes to find where a name already lives.',
      ],
    },
    {
      id: 'm3',
      engine: 'http',
      title: 'Fetch one book',
      goal: '`GET /books/1` answers 200 with `{"book": {...}}`. A book that does not exist is 404 with `{"error": "not found"}` — not 200, and not an empty book.',
      starter: STEP_3,
      cases: [
        {
          name: 'an existing book comes back; a missing one is 404',
          requests: [
            { method: 'POST', path: '/books', body: { title: 'Dune' } },
            { method: 'GET', path: '/books/1' },
            { method: 'GET', path: '/books/99' },
          ],
          expect: [
            { status: 201 },
            { status: 200, body: { book: { id: 1, title: 'Dune' } } },
            { status: 404, body: { error: 'not found' } },
          ],
        },
      ],
      hints: [
        '`request["path"].split("/")` on `/books/1` gives `["", "books", "1"]`. The id is the third piece.',
        'The id in a path is text. `int(...)` turns it into the number your book ids are.',
        'Decide what a missing book is **before** you write the lookup. It is the question part 8 is about.',
      ],
    },
    {
      id: 'm4',
      engine: 'http',
      title: 'Delete a book',
      goal: '`DELETE /books/1` answers 204 with no body, and the book is gone afterwards: fetching it is then 404.',
      starter: STEP_4,
      cases: [
        {
          name: 'deleting answers 204, and the book is really gone',
          requests: [
            { method: 'POST', path: '/books', body: { title: 'Dune' } },
            { method: 'DELETE', path: '/books/1' },
            { method: 'GET', path: '/books/1' },
          ],
          expect: [{ status: 201 }, { status: 204 }, { status: 404, body: { error: 'not found' } }],
        },
      ],
      hints: [
        '204 means "done, and there is nothing to send". Returning `{"status": 204}` with no `"body"` is the whole response.',
        'A body alongside a 204 is refused here, because it is a contradiction: the status says there is no content.',
        '`books.remove(book)` takes the book itself, not its position.',
      ],
    },
    {
      id: 'm5',
      engine: 'http',
      title: 'Say no properly',
      goal: 'A POST with no usable title is 400 with `{"error": "title is required"}`. A method the route does not support is 405. A path the API does not have is 404.',
      starter: STEP_5,
      cases: [
        {
          name: 'each kind of refusal gets its own code',
          requests: [
            { method: 'POST', path: '/books', body: {} },
            { method: 'PUT', path: '/books' },
            { method: 'GET', path: '/authors' },
          ],
          expect: [
            { status: 400, body: { error: 'title is required' } },
            { status: 405 },
            { status: 404 },
          ],
        },
        {
          name: 'a bad request does not add anything to the collection',
          requests: [
            { method: 'POST', path: '/books', body: {} },
            { method: 'GET', path: '/books' },
          ],
          expect: [{ status: 400 }, { status: 200, body: { books: [] } }],
        },
      ],
      hints: [
        'Three different answers to three different questions: the request was wrong (400), the route exists but not for that method (405), the route does not exist (404).',
        '`request["body"].get("title", "")` gives you the title or an empty string, without an error when the key is missing.',
        'The second case is the one that matters: a refused request must leave the world exactly as it was.',
      ],
    },
  ],
  decisions: [
    {
      id: 'd1',
      at: 'Part 3 — architecture',
      question: 'Who decides a book’s id?',
      options: ['The client sends it in the body', 'The server assigns the next number'],
      consequence: {
        'The client sends it in the body':
          'The change request asks for page two of the collection. `offset` only means something against a dependable order, and with client-chosen ids you have none — two clients can post 7 then 3, and "the first two books" is then whatever order you happened to store them in. You can still do it, by sorting on something, and you now have to decide what that something is under pressure.',
        'The server assigns the next number':
          'The change request asks for page two, and you already have the order it needs: ids increase with arrival, so a page is a well-defined thing. You paid for it by taking a decision away from your clients, which is usually the right trade and is not free — a client that wants to choose its own key now cannot.',
      },
    },
    {
      id: 'd2',
      at: 'Part 4 — data model',
      question: 'What is the collection?',
      options: ['A list, in the order books arrived', 'A dictionary keyed by id'],
      consequence: {
        'A list, in the order books arrived':
          'Paging is straightforward: the order you need is the order you already have, and `offset` and `limit` walk it. The price you have been paying all along is that fetching one book is a scan of the whole list — invisible at twenty books, and exactly how a slow endpoint is born.',
        'A dictionary keyed by id':
          'Fetching one book was immediate from milestone 3 onwards. Paging now forces you to say out loud what order the collection has, because a dictionary does not come with one you can point a client at — and that decision, made at part 9 rather than part 4, is the cost.',
      },
    },
  ],
  defect: {
    engine: 'http',
    symptom:
      'A front-end developer reports that when the app opens a book that has been deleted, it shows an empty card with no title instead of a "not found" message. They say the API "returns fine". The handler below is what is deployed; it does return fine, and that is the problem.',
    starter: `books = [{"id": 1, "title": "Dune"}]

def find(book_id):
    for b in books:
        if b["id"] == book_id:
            return b
    return None

def handle(request):
    parts = request["path"].split("/")
    if len(parts) == 2:
        return {"status": 200, "body": {"books": books}}
    book = find(int(parts[2]))
    return {"status": 200, "body": {"book": book}}
`,
    cases: [
      {
        name: 'a book that exists still comes back',
        requests: [{ method: 'GET', path: '/books/1' }],
        expect: [{ status: 200, body: { book: { id: 1, title: 'Dune' } } }],
      },
      {
        name: 'a book that does not exist is 404, not 200 with nothing in it',
        requests: [{ method: 'GET', path: '/books/99' }],
        expect: [{ status: 404, body: { error: 'not found' } }],
      },
    ],
    hints: [
      'Run both cases first and read what came back for book 99. The status says it worked.',
      '`find` returns None when there is no such book. What does the handler do with that?',
      'The client is behaving correctly: it was told 200, so it rendered a book. The lie is on this side.',
    ],
    explanation:
      'The handler never asks whether the book was found. `find` returns `None`, the handler wraps it up and sends 200, and the client — which has no way to know better — renders an empty card. A status code is a claim about the world, and 200 claims "here is the thing you asked for". The fix is to check for `None` and answer 404. The wider lesson is that this defect could not be found in the client, which was correct throughout, and would never appear in a log that only records errors: nothing here is an error.',
  },
  change: {
    engine: 'http',
    request:
      'The collection has grown and the list response is too big. The client wants `GET /books?limit=2&offset=1` to return two books starting from the second. A request with no `limit` or `offset` must behave exactly as it does today — there are clients in the field.',
    starter: `books = []
next_id = 1

def find(book_id):
    for b in books:
        if b["id"] == book_id:
            return b
    return None

def handle(request):
    method = request["method"]
    parts = request["path"].split("/")
    if len(parts) == 2:
        if method == "GET":
            return {"status": 200, "body": {"books": books}}
        if method == "POST":
            book = {"id": next_id, "title": request["body"]["title"]}
            books.append(book)
            next_id = next_id + 1
            return {"status": 201, "body": book}
        return {"status": 405, "body": {"error": "method not allowed"}}
    book = find(int(parts[2]))
    if book == None:
        return {"status": 404, "body": {"error": "not found"}}
    if method == "GET":
        return {"status": 200, "body": {"book": book}}
    return {"status": 405, "body": {"error": "method not allowed"}}
`,
    cases: [
      {
        name: 'a page of two, starting from the second',
        requests: [
          { method: 'POST', path: '/books', body: { title: 'A' } },
          { method: 'POST', path: '/books', body: { title: 'B' } },
          { method: 'POST', path: '/books', body: { title: 'C' } },
          { method: 'GET', path: '/books', query: { limit: '2', offset: '1' } },
        ],
        expect: [
          { status: 201 },
          { status: 201 },
          { status: 201 },
          { status: 200, body: { books: [{ id: 2, title: 'B' }, { id: 3, title: 'C' }] } },
        ],
      },
      {
        name: 'the clients already in the field still get everything',
        requests: [
          { method: 'POST', path: '/books', body: { title: 'A' } },
          { method: 'POST', path: '/books', body: { title: 'B' } },
          { method: 'GET', path: '/books' },
        ],
        expect: [
          { status: 201 },
          { status: 201 },
          { status: 200, body: { books: [{ id: 1, title: 'A' }, { id: 2, title: 'B' }] } },
        ],
      },
      {
        name: 'a page past the end is an empty page, not an error',
        requests: [
          { method: 'POST', path: '/books', body: { title: 'A' } },
          { method: 'GET', path: '/books', query: { limit: '2', offset: '9' } },
        ],
        expect: [{ status: 201 }, { status: 200, body: { books: [] } }],
      },
    ],
    hints: [
      'Query values are text, always. `int(request["query"].get("limit", "10"))` gives you a number and a default in one line.',
      'The existing clients send no query at all, so your defaults have to reproduce today\'s behaviour exactly — that is what the second case is checking.',
      'A page past the end of the collection is an empty page. There is nothing wrong with the request, so there is nothing to report as wrong.',
      'Now reopen the journal. Did D1 give you an order to page over, and did D2 make walking it easy or make you invent one here?',
    ],
  },
  review: [
    'Does every response your handler can return carry a status that is true?',
    'Is there any path through the handler that returns 200 when it does not have the thing it was asked for?',
    'Does a refused request leave the collection exactly as it was?',
    'Which of the four requirements in part 1 did you have to decide for yourself, and did you write it down?',
    'Would your cases have caught the part 8 defect before a front-end developer did?',
    'If a client sent `limit=-1`, what happens — and did you decide that, or did it just happen?',
  ],
};
