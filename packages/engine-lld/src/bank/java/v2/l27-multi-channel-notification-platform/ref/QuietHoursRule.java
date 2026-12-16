public class QuietHoursRule implements SendRule {
  public Verdict check(Notification n) {
    // Security messages (login codes, fraud alerts) are never held back.
    if (n.is(Notification.SECURITY) || !n.user.isQuiet(n.at)) return null;
    return Verdict.defer(n.user.quietEnds(n.at));
  }

  public void accepted(Notification n) {
    // Stateless.
  }
}
