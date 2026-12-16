public class LogRecord {
  private final Levels.Level level;
  private final String logger;
  private final String msg;

  LogRecord(Levels.Level level, String logger, String msg) {
    this.level = level;
    this.logger = logger;
    this.msg = msg;
  }

  public Levels.Level level() { return level; }
  public String logger() { return logger; }
  public String msg() { return msg; }
}
