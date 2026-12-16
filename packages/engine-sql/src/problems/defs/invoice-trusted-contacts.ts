import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select i.invoice_id, c.customer_name, i.price,
       count(ct.contact_email) as contacts_cnt,
       count(tc.customer_id) as trusted_contacts_cnt
from invoices i
join customers c on c.customer_id = i.user_id
left join contacts ct on ct.user_id = c.customer_id
left join customers tc on tc.email = ct.contact_email
group by i.invoice_id, c.customer_name, i.price
order by i.invoice_id;`;

export const invoiceTrustedContacts: SqlProblemDef = {
  id: 'invoice-trusted-contacts',
  title: 'Contacts and trusted contacts behind each invoice',
  catalogueIds: ['lc1364'],
  interpreted: false,
  area: 12,
  concepts: ['a chain of joins across three tables', 'LEFT JOIN keeps customers with no contacts', 'joining a table to itself by email', 'COUNT(column) counts only matched rows', 'GROUP BY every selected column'],
  tables: [
    {
      name: 'customers',
      meaning: 'Customers of an online plant nursery. Each customer has one email address and no two customers share one.',
      columns: [
        { name: 'customer_id', type: 'integer', primaryKey: true, meaning: 'Customer number.' },
        { name: 'customer_name', type: 'text', meaning: 'The customer’s name.' },
        { name: 'email', type: 'text', meaning: 'The customer’s email address.' },
      ],
    },
    {
      name: 'contacts',
      meaning: 'People each customer has saved as a contact for gift deliveries.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, references: 'customers.customer_id', meaning: 'The customer who saved the contact.' },
        { name: 'contact_name', type: 'text', meaning: 'The contact’s name as the customer typed it.' },
        { name: 'contact_email', type: 'text', primaryKey: true, meaning: 'The contact’s email address; if it is a customer’s email, the contact is also a customer.' },
      ],
    },
    {
      name: 'invoices',
      meaning: 'Invoices the nursery issued.',
      columns: [
        { name: 'invoice_id', type: 'integer', primaryKey: true, meaning: 'Invoice number.' },
        { name: 'price', type: 'integer', meaning: 'Invoice total in whole currency units.' },
        { name: 'user_id', type: 'integer', references: 'customers.customer_id', meaning: 'The customer the invoice was issued to.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Priya has three contacts, two of them customers, and two invoices; Aiko has no contacts (0 and 0); Bilal’s only contact is not a customer (1 and 0).',
      rows: {
        customers: [
          [1, 'Priya', 'priya.n@mailbox.test'],
          [2, 'Tomas', 'tomas.k@mailbox.test'],
          [3, 'Aiko', 'aiko.s@mailbox.test'],
          [4, 'Bilal', 'bilal.r@mailbox.test'],
        ],
        contacts: [
          [1, 'Tomas', 'tomas.k@mailbox.test'],
          [1, 'Zara', 'zara.w@mailbox.test'],
          [1, 'Aiko', 'aiko.s@mailbox.test'],
          [2, 'Priya', 'priya.n@mailbox.test'],
          [4, 'Noor', 'noor.h@mailbox.test'],
        ],
        invoices: [
          [501, 120, 1],
          [502, 85, 3],
          [503, 240, 2],
          [504, 60, 1],
          [505, 150, 4],
        ],
      },
    },
    {
      id: 'name-is-not-email',
      name: 'A contact named like a customer but with another email',
      why: 'Elif saved a contact called Marco whose email is not Marco’s customer email, so it is not trusted; Marco has no contacts at all and still appears with 0 and 0.',
      rows: {
        customers: [
          [10, 'Elif', 'elif.d@mailbox.test'],
          [11, 'Marco', 'marco.b@mailbox.test'],
        ],
        contacts: [
          [10, 'Marco', 'marco.b@otherhost.test'],
        ],
        invoices: [
          [900, 45, 10],
          [901, 300, 11],
        ],
      },
    },
    {
      id: 'no-invoices',
      name: 'No invoices issued',
      why: 'Customers and contacts exist, but the answer is one row per invoice, so with no invoices it is empty.',
      rows: {
        customers: [
          [20, 'Hugo', 'hugo.l@mailbox.test'],
        ],
        contacts: [
          [20, 'Ada', 'ada.m@mailbox.test'],
        ],
        invoices: [],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['invoice_id', 'customer_name', 'price', 'contacts_cnt', 'trusted_contacts_cnt'],
      rows: [[501, 'Priya', 120, 3, 2], [502, 'Aiko', 85, 0, 0], [503, 'Tomas', 240, 1, 1], [504, 'Priya', 60, 3, 2], [505, 'Bilal', 150, 1, 0]],
    },
    'name-is-not-email': {
      columns: ['invoice_id', 'customer_name', 'price', 'contacts_cnt', 'trusted_contacts_cnt'],
      rows: [[900, 'Elif', 45, 1, 0], [901, 'Marco', 300, 0, 0]],
    },
    'no-invoices': {
      columns: ['invoice_id', 'customer_name', 'price', 'contacts_cnt', 'trusted_contacts_cnt'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the invoice, the name of the customer it belongs to, and its price.',
      why: 'The answer has one row per invoice, described by these three values.',
      how: 'Invoice 501 shows Priya and 120; invoice 502 shows Aiko and 85.',
      alternatives: 'A correlated subquery could look up customer_name instead of the join on line 5.',
      tradeoff: 'The join reads the name once per invoice and keeps the SELECT list simple.',
      when: 'Reports that decorate a fact row with a lookup value.',
    },
    {
      line: 2,
      what: 'Counts the contacts the invoice’s customer has saved.',
      why: 'COUNT of a contacts column ignores the NULL row a LEFT JOIN makes for a customer without contacts.',
      how: 'Priya has 3 contact rows, so contacts_cnt is 3 on both of her invoices; Aiko gets 0.',
      alternatives: 'count(*) would count Aiko’s NULL row and wrongly give 1.',
      tradeoff: 'Counting a column from the optional side gives true zeros.',
      when: 'Counting children per parent after a LEFT JOIN.',
    },
    {
      line: 3,
      what: 'Counts only the contacts whose email belongs to some customer.',
      why: 'A trusted contact is one who is also a customer, which the second customers join detects.',
      how: 'Of Priya’s contacts, Tomas’s and Aiko’s emails match customers, Zara’s does not: 2.',
      alternatives: "count(*) filter (where tc.customer_id is not null) says the same thing explicitly.",
      tradeoff: 'COUNT of a column already skips NULLs, so no FILTER is needed.',
      when: 'Counting the matched subset of a LEFT JOIN.',
    },
    {
      line: 4,
      what: 'Reads every invoice, calling the table `i`.',
      why: 'Every invoice must appear in the answer exactly once.',
      how: 'Five invoices in the sample, two of them Priya’s.',
      alternatives: 'Starting from customers would also list customers with no invoice.',
      tradeoff: 'Starting from invoices makes the output one row per invoice by construction.',
      when: 'When the fact table defines the rows of the report.',
    },
    {
      line: 5,
      what: 'Attaches the customer the invoice was issued to.',
      why: 'The customer’s name is in the output and their id leads to their contacts.',
      how: 'Invoice 503 has user_id 2, so it is joined to Tomas.',
      alternatives: 'A LEFT JOIN here would only matter if an invoice could name a missing customer.',
      tradeoff: 'The foreign key guarantees a match, so an inner join is safe and states that.',
      when: 'Following a foreign key to its parent row.',
    },
    {
      line: 6,
      what: 'Attaches each of that customer’s saved contacts, keeping customers with none.',
      why: 'Customers with no contacts must still have their invoices reported, with zero counts.',
      how: 'Invoice 501 becomes three rows, one per Priya contact; invoice 502 stays one row with NULL contact columns.',
      alternatives: 'An inner join would drop invoices 502 and, in the second case, 901.',
      tradeoff: 'The LEFT JOIN multiplies rows per contact, which the GROUP BY collapses again.',
      when: 'One-to-many attachments where the many side can be empty.',
    },
    {
      line: 7,
      what: 'Looks up each contact’s email among the customers’ emails.',
      why: 'A contact is trusted exactly when a customer has that email address.',
      how: 'tomas.k@mailbox.test finds customer 2; zara.w@mailbox.test finds nothing and stays NULL.',
      alternatives: 'An EXISTS subquery inside a CASE could test the email without the join.',
      tradeoff: 'Customer emails are unique, so this join never adds rows, only fills tc.',
      when: 'Testing membership of a value in another table while counting.',
    },
    {
      line: 8,
      what: 'Makes one group per invoice, listing every non-aggregated selected column.',
      why: 'The contact rows of one invoice must collapse to one output row.',
      how: 'Invoice 501’s three joined rows form one group with Priya and 120.',
      alternatives: 'group by i.invoice_id, c.customer_id would also be valid, since PostgreSQL knows the keys determine the rest.',
      tradeoff: 'Listing every selected column is accepted everywhere and is what the trace draws.',
      when: 'Grouping after joins that fan out.',
    },
    {
      line: 9,
      what: 'Lists invoices by number and ends the statement.',
      why: 'The source asks for the result ordered by invoice_id.',
      how: 'Rows come out as 501, 502, 503, 504, 505.',
      alternatives: 'Ordering by customer_name would group a customer’s invoices together.',
      tradeoff: 'invoice_id is unique, so the order is fully determined.',
      when: 'Per-invoice reports read in issue order.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated subqueries per invoice',
      sql: `select i.invoice_id, c.customer_name, i.price,
       (select count(*) from contacts ct where ct.user_id = i.user_id) as contacts_cnt,
       (select count(*) from contacts ct
         where ct.user_id = i.user_id
           and ct.contact_email in (select email from customers)) as trusted_contacts_cnt
from invoices i
join customers c on c.customer_id = i.user_id
order by i.invoice_id;`,
      verdict: 'equivalent',
      explanation: 'Each count is computed separately for the invoice’s customer, so no GROUP BY is needed and no rows fan out.',
      readability: 'Each column states its own rule, which some find easier to check.',
      performance: 'Two small lookups per invoice instead of one join and grouping.',
      prefer: 'Either; the join form shows the fan-out and collapse that this problem teaches.',
    },
    {
      name: 'Inner join to contacts',
      sql: `select i.invoice_id, c.customer_name, i.price,
       count(ct.contact_email) as contacts_cnt,
       count(tc.customer_id) as trusted_contacts_cnt
from invoices i
join customers c on c.customer_id = i.user_id
join contacts ct on ct.user_id = c.customer_id
left join customers tc on tc.email = ct.contact_email
group by i.invoice_id, c.customer_name, i.price
order by i.invoice_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'name-is-not-email'],
      explanation: 'Invoices of customers who saved no contacts have nothing to join to and disappear instead of showing 0 and 0.',
      readability: 'Looks almost identical, which makes the bug easy to miss.',
      performance: 'Slightly cheaper.',
      prefer: 'The reference: every invoice must be reported.',
    },
  ],
  debugging: [
    {
      name: 'count(*) for the contacts',
      sql: `select i.invoice_id, c.customer_name, i.price,
       count(*) as contacts_cnt,
       count(tc.customer_id) as trusted_contacts_cnt
from invoices i
join customers c on c.customer_id = i.user_id
left join contacts ct on ct.user_id = c.customer_id
left join customers tc on tc.email = ct.contact_email
group by i.invoice_id, c.customer_name, i.price
order by i.invoice_id;`,
      errorPattern: null,
      differsOn: ['sample', 'name-is-not-email'],
      what: 'No error, but customers with no contacts show contacts_cnt 1.',
      where: '`count(*)` on line 2.',
      why: 'The LEFT JOIN keeps a contactless customer as one row of NULLs, and count(*) counts that row.',
      diagnose: 'An invoice shows 1 contact while the contacts table has none for that customer.',
      fix: 'Count a contacts column: count(ct.contact_email).',
      prevent: 'After a LEFT JOIN, count a column from the right-hand table.',
    },
    {
      name: 'Grouping by the invoice only',
      sql: `select i.invoice_id, c.customer_name, i.price,
       count(ct.contact_email) as contacts_cnt,
       count(tc.customer_id) as trusted_contacts_cnt
from invoices i
join customers c on c.customer_id = i.user_id
left join contacts ct on ct.user_id = c.customer_id
left join customers tc on tc.email = ct.contact_email
group by i.invoice_id
order by i.invoice_id;`,
      errorPattern: 'column "c\\.customer_name" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`c.customer_name` in SELECT with `group by i.invoice_id`.',
      why: 'PostgreSQL lets i.price through because invoice_id is the key of invoices, but it cannot prove one name per group from another table’s column.',
      diagnose: 'An error saying c.customer_name must appear in the GROUP BY clause or be used in an aggregate.',
      fix: 'Add c.customer_name (and i.price, for clarity) to GROUP BY.',
      prevent: 'List every non-aggregated selected column in GROUP BY; MySQL’s looser mode hides this.',
    },
  ],
  experiments: [
    {
      name: 'Zara becomes a customer',
      hypothesis: 'Once Zara’s email belongs to a customer, Priya’s trusted count rises from 2 to 3 on both invoices.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into customers (customer_id, customer_name, email) values (5, 'Zara', 'zara.w@mailbox.test')"],
      why: 'The second customers join now finds a match for zara.w@mailbox.test.',
      conclusion: 'Trust is decided by email membership at query time, not stored on the contact.',
      changesResult: true,
    },
    {
      name: 'Show the joined rows before grouping',
      hypothesis: 'Removing GROUP BY shows one row per contact, with NULLs where a contact is missing or untrusted.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select i.invoice_id, c.customer_name, ct.contact_email, tc.customer_id as trusted_as
from invoices i
join customers c on c.customer_id = i.user_id
left join contacts ct on ct.user_id = c.customer_id
left join customers tc on tc.email = ct.contact_email
order by i.invoice_id, ct.contact_email;`,
      why: 'Invoice 501 fans out to three rows, invoice 502 has one all-NULL row, and Zara’s row has trusted_as NULL.',
      conclusion: 'The counts are simply the non-NULL cells in these columns per invoice.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'An online plant nursery wants to see, for every invoice, how many gift contacts the buyer has saved and how many of those are already customers themselves.',
    statement: 'For each invoice return invoice_id, customer_name, price, contacts_cnt (the number of contacts the invoice’s customer has saved) and trusted_contacts_cnt (how many of those contacts have an email that belongs to a customer). Order by invoice_id.',
    objective: 'Chain an inner join and two LEFT JOINs, then count matched rows per invoice.',
    assumptions: ['Customer emails are unique, so a contact email matches at most one customer.', 'Every invoice belongs to an existing customer.', 'A contact is trusted by email only, never by name.'],
    intuition: 'Spread each invoice out over its customer’s contacts, mark each contact that is also a customer, then squeeze back to one row per invoice and count.',
    construction: ['Start from invoices.', 'Join the customer who was invoiced.', 'LEFT JOIN that customer’s contacts.', 'LEFT JOIN customers again on the contact’s email.', 'Group per invoice and count contacts and matched customers.', 'Order by invoice_id.'],
    processing: 'FROM invoices → JOIN customers → LEFT JOIN contacts → LEFT JOIN customers (by email) → GROUP BY invoice → COUNT twice → SELECT → ORDER BY invoice_id.',
    complexity: 'Joins fan each invoice out to its customer’s contacts: O(invoices × contacts per customer), then one grouping pass.',
    mistakes: ['Inner-joining contacts and losing invoices of contactless customers.', 'count(*) giving 1 for no contacts.', 'Matching trusted contacts by name instead of email.', 'Grouping by invoice_id alone in PostgreSQL.'],
    hints: ['Which invoices belong to a customer with no contacts?', 'What does the row for such an invoice look like after the LEFT JOIN?', 'How can you tell whether an email belongs to a customer?'],
    edgeCases: ['A customer with no contacts: 0 and 0.', 'A contact whose name matches a customer but whose email does not: not trusted.', 'A customer with several invoices: the same counts on each.', 'No invoices: empty.'],
    postgresNotes: ['MySQL (without ONLY_FULL_GROUP_BY) lets you select customer_name while grouping by invoice_id alone; PostgreSQL requires it in GROUP BY.', 'COUNT(column) skips NULLs in both databases, so the zero counts behave the same.'],
    practice: 'Also return how many of each customer’s trusted contacts have at least one invoice of their own.',
  },
};
