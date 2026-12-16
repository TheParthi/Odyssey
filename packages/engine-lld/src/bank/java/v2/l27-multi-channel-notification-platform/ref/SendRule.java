/** Drops or defers a notification, or passes it on (null). */
public interface SendRule {
  Verdict check(Notification n);
  void accepted(Notification n);
}
