public class OptOutRule implements SendRule {
  public Verdict check(Notification n) {
    return n.user.optOut.contains(n.category) ? Verdict.drop(n.user.id + " opted out of " + n.category) : null;
  }

  public void accepted(Notification n) {
    // Stateless.
  }
}
