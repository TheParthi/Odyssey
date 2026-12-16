/** run, wait, or skip (with a reason). */
public class Decision {
  enum Kind { RUN, WAIT, SKIP }

  final Kind kind;
  final String reason;

  private Decision(Kind kind, String reason) {
    this.kind = kind;
    this.reason = reason;
  }

  static final Decision RUN = new Decision(Kind.RUN, null);
  static final Decision WAIT = new Decision(Kind.WAIT, null);

  static Decision skip(String reason) {
    return new Decision(Kind.SKIP, reason);
  }
}
