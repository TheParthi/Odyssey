import { lldCredit, t, type LldProblem } from '../types.js';

export type MeetOp =
  | { readonly op: 'room'; readonly name: string; readonly capacity: number; readonly equipment: ReadonlyArray<string> }
  | { readonly op: 'book'; readonly organizer: string; readonly attendees: ReadonlyArray<string>; readonly start: number; readonly end: number; readonly needs: ReadonlyArray<string> }
  | { readonly op: 'cancel'; readonly meeting: string; readonly by: string }
  | { readonly op: 'schedule'; readonly room: string };

const hhmm = (m: number): string => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

class Room {
  constructor(readonly name: string, readonly capacity: number, readonly equipment: ReadonlySet<string>) {}
}

/** Specification: a rule a room satisfies or not; rules combine with And. */
interface RoomSpec {
  matches(room: Room): boolean;
}
class CapacitySpec implements RoomSpec {
  constructor(private readonly people: number) {}
  matches(room: Room): boolean {
    return room.capacity >= this.people;
  }
}
class EquipmentSpec implements RoomSpec {
  constructor(private readonly item: string) {}
  matches(room: Room): boolean {
    return room.equipment.has(item(this.item));
  }
}
const item = (s: string): string => s.toLowerCase();
class AndSpec implements RoomSpec {
  constructor(private readonly specs: ReadonlyArray<RoomSpec>) {}
  matches(room: Room): boolean {
    return this.specs.every((s) => s.matches(room));
  }
}

class Meeting {
  cancelled = false;
  constructor(
    readonly id: string,
    readonly organizer: string,
    readonly people: ReadonlyArray<string>,
    readonly room: Room,
    readonly start: number,
    readonly end: number,
  ) {}
  overlaps(start: number, end: number): boolean {
    return !this.cancelled && this.start < end && start < this.end;
  }
}

class Scheduler {
  private readonly rooms: Room[] = [];
  private readonly meetings: Meeting[] = [];

  addRoom(name: string, capacity: number, equipment: ReadonlyArray<string>): string {
    if (this.rooms.some((r) => r.name === name)) throw new Error(`Room ${name} already exists`);
    if (!Number.isInteger(capacity) || capacity < 1) throw new Error('Capacity must be at least 1');
    this.rooms.push(new Room(name, capacity, new Set(equipment.map(item))));
    return `room ${name}`;
  }
  book(organizer: string, attendees: ReadonlyArray<string>, start: number, end: number, needs: ReadonlyArray<string>): string {
    if (!Number.isInteger(start) || !Number.isInteger(end) || end <= start) throw new Error('Meeting must end after it starts');
    const people = [organizer, ...attendees.filter((a) => a !== organizer)];
    // People cannot be in two meetings at once, whichever room.
    for (const person of people) {
      const clash = this.meetings.find((m) => m.overlaps(start, end) && m.people.includes(person));
      if (clash !== undefined) return `refused: ${person} is busy (${clash.id})`;
    }
    const spec = new AndSpec([new CapacitySpec(people.length), ...needs.map((n) => new EquipmentSpec(n))]);
    const candidates = this.rooms
      .filter((r) => spec.matches(r) && !this.meetings.some((m) => m.room === r && m.overlaps(start, end)))
      .sort((a, b) => a.capacity - b.capacity || a.name.localeCompare(b.name));
    const room = candidates[0];
    const when = `${hhmm(start)}–${hhmm(end)}`;
    if (room === undefined) return `refused: no room for ${String(people.length)} people${needs.length > 0 ? ` with ${needs.join(', ')}` : ''} at ${when}`;
    const m = new Meeting(`M${String(this.meetings.length + 1)}`, organizer, people, room, start, end);
    this.meetings.push(m);
    return `${m.id}: ${room.name} ${when}, ${String(people.length)} people`;
  }
  cancel(id: string, by: string): string {
    const m = this.meetings.find((x) => x.id === id);
    if (m === undefined) throw new Error(`Unknown meeting ${id}`);
    if (m.cancelled) return `refused: ${id} already cancelled`;
    if (m.organizer !== by) return `refused: only ${m.organizer} can cancel ${id}`;
    m.cancelled = true;
    return `${id} cancelled (${String(m.people.length - 1)} attendees notified)`;
  }
  schedule(roomName: string): string {
    const room = this.rooms.find((r) => r.name === roomName);
    if (room === undefined) throw new Error(`Unknown room ${roomName}`);
    const list = this.meetings
      .filter((m) => m.room === room && !m.cancelled)
      .sort((a, b) => a.start - b.start)
      .map((m) => `${m.id} ${hhmm(m.start)}–${hhmm(m.end)}`);
    return `${roomName}: ${list.length === 0 ? 'free all day' : list.join(', ')}`;
  }
}

function simulate(ops: ReadonlyArray<MeetOp>): string[] {
  const s = new Scheduler();
  return ops.map((o) => {
    switch (o.op) {
      case 'room':
        return s.addRoom(o.name, o.capacity, o.equipment);
      case 'book':
        return s.book(o.organizer, o.attendees, o.start, o.end, o.needs);
      case 'cancel':
        return s.cancel(o.meeting, o.by);
      case 'schedule':
        return s.schedule(o.room);
    }
  });
}

const source = { number: 19, title: 'Meeting Room Booking', level: 'Intermediate', origin: 'owner-brief' } as const;
const rooms: ReadonlyArray<MeetOp> = [
  { op: 'room', name: 'Aspen', capacity: 4, equipment: ['tv'] },
  { op: 'room', name: 'Birch', capacity: 8, equipment: ['projector', 'tv'] },
  { op: 'room', name: 'Cedar', capacity: 12, equipment: ['projector'] },
];
const roomsOut = ['room Aspen', 'room Birch', 'room Cedar'];
const m1: MeetOp = { op: 'book', organizer: 'ana', attendees: ['bo', 'cy'], start: 540, end: 600, needs: [] };
const m1Out = 'M1: Aspen 09:00–10:00, 3 people';

export const l19: LldProblem<ReadonlyArray<MeetOp>, string[]> = {
  id: 'lld-19',
  source,
  credit: lldCredit(source, [
    { label: 'low-level-design-primer — questions list (meeting scheduler prompt)', url: 'https://github.com/prasadgujar/low-level-design-primer/blob/master/questions.md' },
    { label: 'Hello Interview — Design a Meeting Room Booking System (community prompt)', url: 'https://www.hellointerview.com/community/questions/meeting-room-reservations/cmqt1bn3q0am80cadgplx62k5' },
  ]),
  statement:
    'Design meeting-room booking for an office: an organiser books a time slot for a group, stating any equipment needed; the system picks the smallest free room that fits everyone and has the equipment, refuses if any participant is already in another meeting, lets only the organiser cancel (notifying attendees), and shows each room’s schedule.',
  functional: ['Register rooms with capacity and equipment.', 'Book [start, end) for organiser + attendees with equipment needs.', 'Refuse when a participant is busy or no room fits.', 'Organiser-only cancellation with attendee notification; room schedules.'],
  nonFunctional: ['No room or person is double-booked.', 'New room criteria (floor, accessibility) without rewriting selection.'],
  clarifying: [
    { question: 'Which room when several fit?', assumption: 'The smallest that fits, then by name — keeps big rooms for big meetings.' },
    { question: 'Do attendees’ calendars matter?', assumption: 'Yes: a person cannot be in two overlapping meetings.' },
    { question: 'Time representation?', assumption: 'Minutes since midnight; half-open intervals so back-to-back meetings are fine.' },
  ],
  entities: [
    { name: 'Scheduler', responsibility: 'Books, cancels, lists; enforces room and person conflicts.' },
    { name: 'Room', responsibility: 'Name, capacity and equipment.' },
    { name: 'Meeting', responsibility: 'Organiser, people, room, interval; knows if it overlaps.' },
    { name: 'RoomSpec', responsibility: 'A criterion a room meets or not.' },
    { name: 'CapacitySpec', responsibility: 'Room holds at least N people.' },
    { name: 'EquipmentSpec', responsibility: 'Room has an item.' },
    { name: 'AndSpec', responsibility: 'All of several criteria.' },
  ],
  relationships: [
    { from: 'Scheduler', to: 'Room', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Rooms are registered.' },
    { from: 'Scheduler', to: 'Meeting', kind: 'composition', multiplicity: '1 → 0..*', why: 'Meetings are created by the scheduler.' },
    { from: 'Meeting', to: 'Room', kind: 'association', multiplicity: '0..* → 1', why: 'A meeting happens in one room.' },
    { from: 'CapacitySpec', to: 'RoomSpec', kind: 'realization', multiplicity: '', why: 'One room criterion.' },
    { from: 'EquipmentSpec', to: 'RoomSpec', kind: 'realization', multiplicity: '', why: 'One room criterion.' },
    { from: 'AndSpec', to: 'RoomSpec', kind: 'realization', multiplicity: '', why: 'A combined criterion is still a criterion.' },
    { from: 'AndSpec', to: 'RoomSpec', kind: 'aggregation', multiplicity: '1 → 1..*', why: 'It combines other criteria.' },
  ],
  model: {
    types: [
      t('sch', 'Scheduler', 'class', ['addRoom:booking', 'book:booking', 'cancel:booking', 'schedule:booking'], [['rooms', 'room'], ['meetings', 'meet']]),
      t('room', 'Room', 'class', ['capacity:rooms']),
      t('meet', 'Meeting', 'class', ['overlaps:booking'], [['room', 'room']]),
      t('spec', 'RoomSpec', 'interface', ['matches:criteria']),
      t('cap', 'CapacitySpec', 'class', ['matches:criteria'], [], ['spec']),
      t('eq', 'EquipmentSpec', 'class', ['matches:criteria'], [], ['spec']),
      t('and', 'AndSpec', 'class', ['matches:criteria'], [['specs', 'spec']], ['spec']),
    ],
  },
  patterns: [
    { name: 'Specification', where: 'RoomSpec, CapacitySpec, EquipmentSpec, AndSpec', why: 'Room criteria are small objects that combine; adding “on floor 3” is a new spec, not a new branch in the scheduler.' },
    { name: 'Composite (of specifications)', where: 'AndSpec', why: 'A combination of rules is used exactly like a single rule.' },
  ],
  simulate,
  code: [
    { src: '/** Specification: a rule a room satisfies or not; rules combine with And. */', what: 'Criteria as objects.', why: 'Selection rules grow; each new one is a class.', how: 'The scheduler builds an AndSpec from the request.' },
    { src: 'return this.specs.every((s) => s.matches(room));', what: 'A combined rule matches when all parts do.', why: 'Lets requests mix capacity and any number of equipment needs.', how: 'An Or or Not spec would follow the same shape.' },
    { src: '// People cannot be in two meetings at once, whichever room.', what: 'Person conflicts are checked before rooms.', why: 'A free room is useless if the people are busy.', how: 'Reports the first busy person and the clashing meeting.' },
    { src: '.sort((a, b) => a.capacity - b.capacity || a.name.localeCompare(b.name));', what: 'Smallest fitting room first.', why: 'Big rooms stay available for big meetings.', how: 'Name breaks ties so results are deterministic.' },
    { src: "if (m.organizer !== by) return `refused: only ${m.organizer} can cancel ${id}`;", what: 'Only the organiser cancels.', why: 'Attendees should not be able to remove a meeting for everyone.', how: 'Cancelling notifies the other participants.' },
  ],
  sample: [...rooms, m1, { op: 'schedule', room: 'Aspen' }],
  cases: [
    { name: 'smallest room that fits', kind: 'example', input: [...rooms, m1, { op: 'book', organizer: 'raj', attendees: ['kim'], start: 540, end: 600, needs: [] }, { op: 'schedule', room: 'Aspen' }], expected: [...roomsOut, m1Out, 'M2: Birch 09:00–10:00, 2 people', 'Aspen: M1 09:00–10:00'], why: 'Aspen is taken at 9, so the next smallest fitting room is chosen.' },
    { name: 'equipment and back-to-back', kind: 'edge', input: [...rooms, m1, { op: 'book', organizer: 'raj', attendees: ['kim', 'lee'], start: 600, end: 660, needs: ['projector'] }, { op: 'book', organizer: 'ana', attendees: ['bo'], start: 600, end: 630, needs: [] }, { op: 'schedule', room: 'Aspen' }], expected: [...roomsOut, m1Out, 'M2: Birch 10:00–11:00, 3 people', 'M3: Aspen 10:00–10:30, 2 people', 'Aspen: M1 09:00–10:00, M3 10:00–10:30'], why: 'Aspen lacks a projector; a 10:00 start follows a 10:00 end without clash.' },
    { name: 'busy people, oversize groups, cancellation rights', kind: 'failure', input: [...rooms, m1, { op: 'book', organizer: 'raj', attendees: ['bo'], start: 570, end: 630, needs: [] }, { op: 'book', organizer: 'zed', attendees: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l'], start: 700, end: 760, needs: [] }, { op: 'cancel', meeting: 'M1', by: 'bo' }, { op: 'cancel', meeting: 'M1', by: 'ana' }, { op: 'book', organizer: 'raj', attendees: ['bo'], start: 570, end: 630, needs: [] }], expected: [...roomsOut, m1Out, 'refused: bo is busy (M1)', 'refused: no room for 13 people at 11:40–12:40', 'refused: only ana can cancel M1', 'M1 cancelled (2 attendees notified)', 'M2: Aspen 09:30–10:30, 2 people'], why: 'Conflicts are by person as well as room; cancellation frees both.' },
  ],
  invalid: [
    { name: 'ends before it starts', input: [...rooms, { op: 'book', organizer: 'a', attendees: [], start: 600, end: 600, needs: [] }], error: 'end after it starts', why: 'A meeting has a duration.' },
    { name: 'unknown room', input: [...rooms, { op: 'schedule', room: 'Oak' }], error: 'Unknown room', why: 'Only registered rooms have schedules.' },
    { name: 'duplicate room', input: [...rooms, { op: 'room', name: 'Aspen', capacity: 2, equipment: [] }], error: 'already exists', why: 'Room names are unique.' },
  ],
  edgeCases: ['A meeting ending exactly when another starts.', 'The organiser also listed as an attendee (counted once).', 'Needing equipment no room has.', 'Cancelling twice.'],
  extensions: ['Recurring weekly meetings with exceptions.', 'Suggesting the nearest free slot when refused.', 'Auto-release of rooms when nobody checks in within 10 minutes.'],
  alternatives: [
    { name: 'Room selection with if-checks in the scheduler', tradeoff: 'Short for two criteria; grows a branch per new criterion.' },
    { name: 'Per-room interval tree', tradeoff: 'O(log n) conflict checks for busy calendars; more code than a scan.' },
  ],
  tradeoffs: [
    { decision: 'Room choice', chose: 'Smallest fit', gaveUp: 'Preferences such as “nearest to the organiser”.' },
    { decision: 'Conflict check', chose: 'Linear scan', gaveUp: 'Speed with thousands of meetings per day.' },
  ],
  hints: ['Besides the room, whose calendar can clash?', 'How would you add “needs a whiteboard” without editing the selection code?', 'Check people first, then filter rooms with combinable specifications, pick the smallest, use half-open intervals.'],
  rubric: [
    { dimension: 'Conflicts', weak: 'Rooms only, off-by-one.', solid: 'Room intervals.', strong: 'Rooms and people, half-open intervals tested at the boundary.' },
    { dimension: 'Extensible criteria', weak: 'Hard-coded checks.', solid: 'A filter method.', strong: 'Specification objects that combine.' },
    { dimension: 'Selection', weak: 'First room found.', solid: 'Capacity fit.', strong: 'Smallest fit with deterministic ties.' },
    { dimension: 'Permissions', weak: 'Anyone cancels.', solid: 'Organiser only.', strong: 'Organiser only, attendees notified.' },
  ],
  requirementChanges: [
    { change: 'Weekly recurring meetings.', impact: 'One booking stands for many intervals.', response: 'A Recurrence rule expanding to occurrences within a window; conflict checks run over each occurrence; exceptions stored per date.' },
    { change: 'Rooms on several floors; prefer the organiser’s floor.', impact: 'Ordering of candidates changes.', response: 'Keep specs for filtering; add a ranking strategy (same floor first, then smallest).' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Rooms: A(4, tv), B(8, projector). 3 people need a projector. Which room?', options: ['A', 'B', 'Refused'], answer: 1, why: 'A lacks a projector.' },
    { competency: 'applicative', prompt: 'Add “wheelchair accessible” as a requirement. What changes?', answer: 'Rooms gain an accessible flag (or equipment item), and an AccessibleSpec is added to the AndSpec when requested; the scheduler logic stays the same.', why: 'Specification pattern.' },
  ],
};
