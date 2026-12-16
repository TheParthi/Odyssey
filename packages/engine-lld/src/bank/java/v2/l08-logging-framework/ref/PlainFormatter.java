public class PlainFormatter implements Formatter {
  public String format(LogRecord record) {
    String req = record.request() == null ? "" : " [" + record.request() + "]";
    return "[" + record.level() + "] " + (record.logger().equals("") ? "root" : record.logger()) + req + ": " + record.msg();
  }
}
