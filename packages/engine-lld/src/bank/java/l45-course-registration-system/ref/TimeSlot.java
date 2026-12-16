public class TimeSlot {
  private final String day;
  private final long start;
  private final long end;

  TimeSlot(String day, long start, boolean startWhole, long end, boolean endWhole) {
    if (!startWhole || !endWhole || start < 0 || end > 24 || start >= end) throw new IllegalArgumentException("Invalid time slot");
    this.day = day;
    this.start = start;
    this.end = end;
  }

  // Half-open intervals: a class ending at 11 does not clash with one starting at 11.
  boolean overlaps(TimeSlot o) {
    return day.equals(o.day) && start < o.end && o.start < end;
  }

  String label() {
    return day + " " + start + "–" + end;
  }
}
