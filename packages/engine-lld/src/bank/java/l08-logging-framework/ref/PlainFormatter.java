public class PlainFormatter implements Formatter {
  public String format(LogRecord record) {
    return "[" + record.level() + "] " + (record.logger().equals("") ? "root" : record.logger()) + ": " + record.msg();
  }
}
