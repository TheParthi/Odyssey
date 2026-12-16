// Planted bug: a logger's threshold ignores its ancestors' levels, so a level set on a parent does not filter its children.
import java.util.ArrayList;
import java.util.List;

public class Logger {
  private Levels.Level level = null;
  private final List<Appender> appenders = new ArrayList<>();
  private final String name;
  private final Logger parent;

  Logger(String name, Logger parent) {
    this.name = name;
    this.parent = parent;
  }

  void setLevel(Levels.Level next) { level = next; }
  void addAppender(Appender appender) { appenders.add(appender); }

  public Levels.Level effectiveLevel() {
    if (level != null) return level;
    return Levels.Level.INFO;
  }

  public String log(Levels.Level level, String msg) {
    Levels.Level threshold = effectiveLevel();
    if (Levels.rank(level) < Levels.rank(threshold)) return "dropped (below " + threshold + ")";
    LogRecord record = new LogRecord(level, name, msg);
    List<String> written = new ArrayList<>();
    // Own appenders first, then each ancestor's: a record travels up the hierarchy.
    for (Logger current = this; current != null; current = current.parent) {
      for (Appender appender : current.appenders) {
        String line = appender.append(record);
        if (line != null) written.add(line);
      }
    }
    return written.isEmpty() ? "no appender wrote it" : String.join("; ", written);
  }
}
