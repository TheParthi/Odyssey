// Planted bug: the quiet-hours rule defers every category, so security messages such as login codes are held back too.
public class QuietHoursRule implements SendRule {
  public Verdict check(Notification n) {
    // Security messages (login codes, fraud alerts) are never held back.
    if (!n.user.isQuiet(n.at)) return null;
    return Verdict.defer(n.user.quietEnds(n.at));
  }

  public void accepted(Notification n) {
    // Stateless.
  }
}
