import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

public class Scheduler {
  private final List<Room> rooms = new ArrayList<>();
  private final List<Meeting> meetings = new ArrayList<>();

  static String item(String s) {
    return s.toLowerCase();
  }

  static String hhmm(long m) {
    return pad2(Math.floorDiv(m, 60)) + ":" + pad2(m % 60);
  }

  private static String pad2(long n) {
    String s = String.valueOf(n);
    return s.length() < 2 ? "0" + s : s;
  }

  private static boolean isInteger(double x) {
    return !Double.isInfinite(x) && x == Math.floor(x);
  }

  public String addRoom(String name, double capacityD, List<String> equipment, double floorD) {
    if (!isInteger(floorD) || floorD < 0) throw new IllegalArgumentException("Floor must be a whole number");
    for (Room r : rooms) if (r.name.equals(name)) throw new IllegalArgumentException("Room " + name + " already exists");
    if (!isInteger(capacityD) || capacityD < 1) throw new IllegalArgumentException("Capacity must be at least 1");
    Set<String> eq = new LinkedHashSet<>();
    for (String e : equipment) eq.add(item(e));
    rooms.add(new Room(name, (long) capacityD, eq, (long) floorD));
    return "room " + name;
  }

  public String book(String organizer, List<String> attendees, double startD, double endD, List<String> needs, Long floor) {
    FloorFirstRanking ranking = new FloorFirstRanking(floor);
    if (!isInteger(startD) || !isInteger(endD) || endD <= startD) throw new IllegalArgumentException("Meeting must end after it starts");
    long start = (long) startD;
    long end = (long) endD;
    List<String> people = new ArrayList<>();
    people.add(organizer);
    for (String a : attendees) if (!a.equals(organizer)) people.add(a);
    // People cannot be in two meetings at once, whichever room.
    for (String person : people) {
      for (Meeting m : meetings) {
        if (m.overlaps(start, end) && m.people.contains(person)) return "refused: " + person + " is busy (" + m.id + ")";
      }
    }
    List<RoomSpec> specs = new ArrayList<>();
    specs.add(new CapacitySpec(people.size()));
    for (String n : needs) specs.add(new EquipmentSpec(n));
    RoomSpec spec = new AndSpec(specs);
    List<Room> candidates = new ArrayList<>();
    for (Room r : rooms) {
      if (!spec.matches(r)) continue;
      boolean taken = false;
      for (Meeting m : meetings) if (m.room == r && m.overlaps(start, end)) taken = true;
      if (!taken) candidates.add(r);
    }
    candidates.sort(ranking);
    String when = hhmm(start) + "–" + hhmm(end);
    if (candidates.isEmpty()) return "refused: no room for " + people.size() + " people" + (needs.size() > 0 ? " with " + String.join(", ", needs) : "") + " at " + when;
    Room room = candidates.get(0);
    Meeting m = new Meeting("M" + (meetings.size() + 1), organizer, people, room, start, end);
    meetings.add(m);
    return m.id + ": " + room.name + " " + when + ", " + people.size() + " people";
  }

  public String cancel(String id, String by) {
    Meeting m = null;
    for (Meeting x : meetings) if (x.id.equals(id)) { m = x; break; }
    if (m == null) throw new IllegalArgumentException("Unknown meeting " + id);
    if (m.isCancelled()) return "refused: " + id + " already cancelled";
    if (!m.organizer.equals(by)) return "refused: only " + m.organizer + " can cancel " + id;
    m.cancel();
    return id + " cancelled (" + (m.people.size() - 1) + " attendees notified)";
  }

  public String schedule(String roomName) {
    Room room = null;
    for (Room r : rooms) if (r.name.equals(roomName)) { room = r; break; }
    if (room == null) throw new IllegalArgumentException("Unknown room " + roomName);
    List<Meeting> list = new ArrayList<>();
    for (Meeting m : meetings) if (m.room == room && !m.isCancelled()) list.add(m);
    list.sort((a, b) -> Long.compare(a.start, b.start));
    List<String> parts = new ArrayList<>();
    for (Meeting m : list) parts.add(m.id + " " + hhmm(m.start) + "–" + hhmm(m.end));
    return roomName + ": " + (parts.isEmpty() ? "free all day" : String.join(", ", parts));
  }
}
