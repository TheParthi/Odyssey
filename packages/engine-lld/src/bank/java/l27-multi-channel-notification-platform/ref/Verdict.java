/** A rule's answer: drop the message (with a reason) or defer it until a time. */
public class Verdict {
  final String drop;
  final long deferUntil;

  private Verdict(String drop, long deferUntil) {
    this.drop = drop;
    this.deferUntil = deferUntil;
  }

  boolean isDrop() {
    return drop != null;
  }

  static Verdict drop(String reason) {
    return new Verdict(reason, 0);
  }

  static Verdict defer(long until) {
    return new Verdict(null, until);
  }
}
