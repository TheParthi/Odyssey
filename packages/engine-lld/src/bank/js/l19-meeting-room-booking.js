// Meeting Room Booking (lld-19): the reference design in plain JavaScript.
// Room rules are specifications that combine with And, so new criteria need no new selection code.

const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

const item = (s) => s.toLowerCase();

class Room {
  constructor(name, capacity, equipment) {
    this.name = name;
    this.capacity = capacity;
    this.equipment = equipment;
  }
}

class CapacitySpec {
  constructor(people) {
    this.people = people;
  }
  matches(room) {
    return room.capacity >= this.people;
  }
}

class EquipmentSpec {
  constructor(name) {
    this.item = name;
  }
  matches(room) {
    return room.equipment.has(item(this.item));
  }
}

class AndSpec {
  constructor(specs) {
    this.specs = specs;
  }
  matches(room) {
    return this.specs.every((s) => s.matches(room));
  }
}

class Meeting {
  constructor(id, organizer, people, room, start, end) {
    this.id = id;
    this.organizer = organizer;
    this.people = people;
    this.room = room;
    this.start = start;
    this.end = end;
    this.cancelled = false;
  }
  overlaps(start, end) {
    return !this.cancelled && this.start < end && start < this.end;
  }
}

class Scheduler {
  constructor() {
    this.rooms = [];
    this.meetings = [];
  }
  addRoom(name, capacity, equipment) {
    if (this.rooms.some((r) => r.name === name)) throw new Error(`Room ${name} already exists`);
    if (!Number.isInteger(capacity) || capacity < 1) throw new Error('Capacity must be at least 1');
    this.rooms.push(new Room(name, capacity, new Set(equipment.map(item))));
    return `room ${name}`;
  }
  book(organizer, attendees, start, end, needs) {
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
    if (room === undefined) return `refused: no room for ${people.length} people${needs.length > 0 ? ` with ${needs.join(', ')}` : ''} at ${when}`;
    const m = new Meeting(`M${this.meetings.length + 1}`, organizer, people, room, start, end);
    this.meetings.push(m);
    return `${m.id}: ${room.name} ${when}, ${people.length} people`;
  }
  cancel(id, by) {
    const m = this.meetings.find((x) => x.id === id);
    if (m === undefined) throw new Error(`Unknown meeting ${id}`);
    if (m.cancelled) return `refused: ${id} already cancelled`;
    if (m.organizer !== by) return `refused: only ${m.organizer} can cancel ${id}`;
    m.cancelled = true;
    return `${id} cancelled (${m.people.length - 1} attendees notified)`;
  }
  schedule(roomName) {
    const room = this.rooms.find((r) => r.name === roomName);
    if (room === undefined) throw new Error(`Unknown room ${roomName}`);
    const list = this.meetings
      .filter((m) => m.room === room && !m.cancelled)
      .sort((a, b) => a.start - b.start)
      .map((m) => `${m.id} ${hhmm(m.start)}–${hhmm(m.end)}`);
    return `${roomName}: ${list.length === 0 ? 'free all day' : list.join(', ')}`;
  }
}

function simulate(script) {
  const s = new Scheduler();
  return script.map((o) => {
    switch (o.op) {
      case 'room':
        return s.addRoom(o.name, o.capacity, o.equipment);
      case 'book':
        return s.book(o.organizer, o.attendees, o.start, o.end, o.needs);
      case 'cancel':
        return s.cancel(o.meeting, o.by);
      case 'schedule':
        return s.schedule(o.room);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
