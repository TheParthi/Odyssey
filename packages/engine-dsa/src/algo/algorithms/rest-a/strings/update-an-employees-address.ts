import { word } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface Address {
  readonly city: string;
  readonly pinCode: number;
}

interface Employee {
  readonly id: number;
  readonly name: string;
  readonly address: Address;
}

interface In {
  readonly employee: Employee;
  readonly newAddress: Address;
}

const header = solveNote(
  'gives the employee the new city and PIN code while keeping the id and the name, and returns the employee record',
  'employee (id, name and a nested address of city and pinCode) and newAddress (city and pinCode)',
  'Objects stand in for the C++ structs; in the original the employee is passed by reference and changed in place.',
  'Editing one nested part of a record, such as a customer\'s delivery address or a user\'s settings.',
);

const TEXT = { min: 1, max: 30, alphabet: /^[A-Za-z ]+$/, describe: 'English letters and spaces' };

function fieldOf(rec: unknown, path: ReadonlyArray<string>): string {
  let cur: unknown = rec;
  for (const k of path) {
    if (cur === null || typeof cur !== 'object') return '';
    cur = (cur as Record<string, unknown>)[k];
  }
  return typeof cur === 'number' || typeof cur === 'string' ? S(cur) : '';
}

const PATHS: ReadonlyArray<ReadonlyArray<string>> = [['id'], ['name'], ['address', 'city'], ['address', 'pinCode']];

/** The four fields before the call and in the record being built or changed; changed cells are lit. */
function picture(before: Employee, now: unknown): Viz {
  const rows = PATHS.map((p) => [fieldOf(before, p), fieldOf(now, p)]);
  return gridViz(rows, {
    rowLabels: ['id', 'name', 'address.city', 'address.pinCode'],
    colLabels: ['given', 'now'],
    tones: rows.map((r) => ['muted' as const, r[1] === '' ? ('muted' as const) : r[1] !== r[0] ? ('on' as const) : ('done' as const)]),
    depsLabel: 'only the two address fields may change',
  });
}

export const updateAnEmployeesAddress = problem<In, Employee>({
  id: 'update-an-employees-address',
  title: 'Update an Employee’s Address',
  source: restCredit(1450, 'Update an Employee’s Address', [tufPage('update-an-employees-address', 'Update an Employee’s Address')]),
  family: 'string',
  catalogueIds: ['t1450'],
  fields: [
    { name: 'id', label: 'Employee id', hint: 'A whole number from 0 to 10^9.' },
    { name: 'name', label: 'Name', hint: '1 to 30 English letters and spaces, such as Nila Raman.' },
    { name: 'city', label: 'Current city', hint: '1 to 30 English letters and spaces.' },
    { name: 'pinCode', label: 'Current PIN code', hint: 'A whole number from 0 to 999999.' },
    { name: 'newCity', label: 'New city', hint: '1 to 30 English letters and spaces.' },
    { name: 'newPinCode', label: 'New PIN code', hint: 'A whole number from 0 to 999999.' },
  ],
  limits: 'id from 0 to 10^9 and PIN codes from 0 to 999999, as in the original; name and cities of 1–30 letters and spaces (the original allows 100), without leading or trailing spaces.',
  parse(raw): Parsed<In> {
    const id = intValue(raw['id'], 'id', 0, 1e9);
    if (!id.ok) return id;
    const name = word(raw['name'], 'name', TEXT);
    if (!name.ok) return name;
    const city = word(raw['city'], 'city', TEXT);
    if (!city.ok) return city;
    const pin = intValue(raw['pinCode'], 'pinCode', 0, 999999);
    if (!pin.ok) return pin;
    const newCity = word(raw['newCity'], 'newCity', TEXT);
    if (!newCity.ok) return newCity;
    const newPin = intValue(raw['newPinCode'], 'newPinCode', 0, 999999);
    if (!newPin.ok) return newPin;
    return { ok: true, input: { employee: { id: id.input, name: name.input, address: { city: city.input, pinCode: pin.input } }, newAddress: { city: newCity.input, pinCode: newPin.input } } };
  },
  oracle({ employee, newAddress }) {
    const copy = JSON.parse(JSON.stringify(employee)) as { id: number; name: string; address: { city: string; pinCode: number } };
    Object.assign(copy.address, newAddress);
    return copy;
  },
  format: (o) => `id = ${S(o.id)}\nname = ${o.name}\naddress.city = ${o.address.city}\naddress.pinCode = ${S(o.address.pinCode)}`,
  pic(v: Vars, input) {
    return picture(input.employee, v['employee']);
  },
  brute: {
    name: 'Build a brand-new record',
    idea: 'Make a fresh, empty employee and copy every field into it: the id and the name from the old record, and the city and PIN code from the new address. The result looks right, but the caller\'s own employee is never changed, and every field is copied even though only two of them change.',
    watch: ['updated', 'employee'],
    pic(v: Vars, input) {
      return picture(input.employee, v['updated']);
    },
    listing: `function solve({ employee, newAddress }) {
  const updated = {};
  updated.id = employee.id;
  updated.name = employee.name;
  updated.address = {};
  updated.address.city = newAddress.city;
  updated.address.pinCode = newAddress.pinCode;
  return updated;
}`,
    notes: [
      header,
      N(2, 'Creates an empty record for the new employee.', 'This version builds a separate copy instead of changing the one it was given.', 'An empty object literal; its fields are added on the next lines.', 'Changing employee directly is shorter and is what pass-by-reference asks for.', 'Building a record field by field, as when copying a struct by hand.'),
      N(3, 'Copies the id across unchanged.', 'The id must stay the same after the update.', 'Reads employee.id and writes it under the same field name.', 'Forgetting this line would silently lose the id.', 'Copying a field that must survive an update.'),
      N(4, 'Copies the name across unchanged.', 'The name must also stay the same.', 'Reads employee.name and stores the same text.', 'Spreading {...employee} would copy every top field at once.', 'Copying a field that must survive an update.'),
      N(5, 'Creates an empty nested address.', 'The address is its own small record inside the employee.', 'Assigns a fresh empty object to updated.address.', 'Reusing newAddress itself would share one object between two records.', 'Building a nested struct inside an outer one.'),
      N(6, 'Puts the new city into the copy.', 'The city is one of the two fields the update changes.', 'Reads newAddress.city and writes it into updated.address.city.', 'Writing to employee.address.city would change the original instead.', 'Setting a field of a nested record.'),
      N(7, 'Puts the new PIN code into the copy.', 'The PIN code is the other field the update changes.', 'Reads newAddress.pinCode and writes it into updated.address.pinCode.', 'Swapping the city and PIN lines changes nothing; both are independent.', 'Setting a field of a nested record.'),
      N(8, 'Returns the newly built record.', 'The copy now holds the old id and name with the new address.', 'The original employee object was never touched.', 'A real void function in C++ would return nothing; here the record is returned so it can be checked.', 'Returning a freshly built value instead of mutating.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'Every field goes into a new record; in C++ that copies the name and city strings, so work and memory grow with L, their total length (JavaScript shares the strings, but the original record is still duplicated).' },
  },
  optimal: {
    name: 'Change the two address fields in place',
    idea: 'The employee was handed over by reference, so change it directly: write the new city and the new PIN code into its address. The id and the name are simply never touched, which is exactly why they stay the same.',
    watch: ['employee', 'employee.address.city', 'employee.address.pinCode'],
    listing: `function solve({ employee, newAddress }) {
  employee.address.city = newAddress.city;
  employee.address.pinCode = newAddress.pinCode;
  return employee;
}`,
    notes: [
      header,
      N(2, 'Writes the new city into the employee\'s own address.', 'The task changes the record it was given, not a copy of it.', 'Dot notation walks from employee into its nested address and sets city.', 'Replacing the whole address object also works but creates a new object.', 'Updating one field of a nested record in place.'),
      N(3, 'Writes the new PIN code into the same address.', 'The PIN code belongs with the city; both must come from the new address.', 'Sets employee.address.pinCode to newAddress.pinCode.', 'Mixing up fields, for example writing the PIN into the id, is the classic slip here.', 'Updating a second field of the same nested record.'),
      N(4, 'Returns the same, now updated, employee.', 'The id and name were never written, so they are unchanged.', 'The returned object is the very one passed in.', 'The original returns nothing (void); returning it here lets the result be checked.', 'Mutating through a reference and handing the same object back.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Exactly two field assignments whatever the record holds; no copy of the employee is made.' },
  },
  teaching: {
    statement: 'An employee record holds an id, a name and an address; the address itself is a small record of a city and a PIN code. Given an employee and a new address, change the employee so that the city and PIN code are the new ones, while the id and the name stay exactly as they were. In the original the employee is passed by reference and the function returns nothing; here the updated record is returned so it can be shown.',
    inputFormat: 'id, name, city and pinCode: the employee as it is now. newCity and newPinCode: the new address.',
    outputFormat: 'The employee after the update, one field per line: id, name, address.city and address.pinCode.',
    intuition: 'Only the nested address changes. Reaching into it with employee.address.city and employee.address.pinCode and assigning the new values is the whole job; whatever is not assigned keeps its value.',
    bruteForce: 'Build a whole new employee, copying the id and name and filling in the new address. It prints the right result, but the caller\'s record is unchanged and every field is copied.',
    optimal: 'Assign the two address fields of the given employee in place. O(1) time and memory, and the caller sees the change.',
    edgeCases: ['id is 0: it is a real id and must stay 0.', 'A PIN code of 0 (old or new) is a valid number and prints as 0.', 'The new address equals the old one: nothing visibly changes.', 'Names and cities with spaces inside, such as "New Delhi".'],
    mistakes: ['Updating a copy of the employee (passing by value in C++) so the caller never sees the change.', 'Writing the new PIN code into the id or the name instead of the address.', 'Making the employee share the newAddress object, so a later change to one silently changes the other.'],
    hints: ['Which fields are allowed to change, and where do they live inside the record?', 'How do you reach a field of a record that sits inside another record?'],
    interview: 'The point is reference versus value: in C++ the parameter Employee& lets the function change the caller\'s object, while Employee (by value) would change only a copy. Be ready to explain when a copy is wanted instead, for example to keep an audit history.',
  },
  examples: [
    { name: 'Moving to a new city', raw: { id: '417', name: 'Nila Raman', city: 'Madurai', pinCode: '625001', newCity: 'Hyderabad', newPinCode: '500081' }, why: 'City and PIN code both change; the id 417 and the name with a space stay the same.' },
    { name: 'Zero id and zero PIN', raw: { id: '0', name: 'Omar', city: 'Agra', pinCode: '282001', newCity: 'Port Blair', newPinCode: '0' }, why: 'id 0 and a new PIN of 0 are real values and must print as 0, not vanish.' },
    { name: 'Same address again', raw: { id: '1000000000', name: 'Li Wei', city: 'Kochi', pinCode: '682001', newCity: 'Kochi', newPinCode: '682001' }, why: 'The new address equals the old one, so the record comes out exactly as it went in.' },
  ],
  generate(rand) {
    const cities = ['Agra', 'Kochi', 'Pune', 'Surat', 'Port Blair', 'New Delhi', 'Shimla', 'Ooty'];
    const names = ['Asha', 'Dev Kumar', 'Iris', 'Kiran Rao', 'Mo', 'Tara Singh'];
    const pin = (): number => (rand() < 0.1 ? 0 : randInt(rand, 100000, 999999));
    const pick = (xs: ReadonlyArray<string>): string => xs[randInt(rand, 0, xs.length - 1)] ?? 'Agra';
    return { id: S(rand() < 0.15 ? 0 : randInt(rand, 1, 1e9)), name: pick(names), city: pick(cities), pinCode: S(pin()), newCity: pick(cities), newPinCode: S(pin()) };
  },
});
