public abstract class Jump {
  final long start;
  final long end;
  final String kind;

  Jump(long start, long end, String kind) {
    this.start = start;
    this.end = end;
    this.kind = kind;
  }

  /** Why this jump points the wrong way for its kind, or null if it is fine. Each kind answers. */
  abstract String wrongWay();

  /** Where a player who lands here ends up. A fixed jump goes to its end. */
  long destination() {
    return end;
  }
}
