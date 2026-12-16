public class LogRecord {
  private final Levels.Level level;
  private final String logger;
  private final String msg;
  /** The request id, or null outside a request. */
  private final String request;

  LogRecord(Levels.Level level, String logger, String msg, String request) {
    this.level = level;
    this.logger = logger;
    this.msg = msg;
    this.request = request;
  }

  public Levels.Level level() { return level; }
  public String logger() { return logger; }
  public String msg() { return msg; }
  public String request() { return request; }
}
