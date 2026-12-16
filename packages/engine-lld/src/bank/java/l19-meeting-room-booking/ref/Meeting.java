import java.util.List;

public class Meeting {
  final String id;
  final String organizer;
  final List<String> people;
  final Room room;
  final long start;
  final long end;
  private boolean cancelled = false;

  Meeting(String id, String organizer, List<String> people, Room room, long start, long end) {
    this.id = id;
    this.organizer = organizer;
    this.people = people;
    this.room = room;
    this.start = start;
    this.end = end;
  }

  boolean isCancelled() {
    return cancelled;
  }

  void cancel() {
    cancelled = true;
  }

  boolean overlaps(long start, long end) {
    return !cancelled && this.start < end && start < this.end;
  }
}
