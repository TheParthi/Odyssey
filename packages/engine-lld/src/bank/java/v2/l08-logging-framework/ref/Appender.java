public class Appender {
  private boolean failing = false;
  private final String name;
  private final Formatter formatter;
  private final Levels.Level min;

  Appender(String name, Formatter formatter, Levels.Level min) {
    this.name = name;
    this.formatter = formatter;
    this.min = min;
  }

  public String name() { return name; }
  void breakDestination() { failing = true; }

  /** Writes one record, or returns null when it is below this appender's minimum. A broken destination reports failure instead of throwing into the caller. */
  public String append(LogRecord record) {
    if (Levels.rank(record.level()) < Levels.rank(min)) return null;
    if (failing) return name + ": FAILED";
    return name + ": " + formatter.format(record);
  }
}
