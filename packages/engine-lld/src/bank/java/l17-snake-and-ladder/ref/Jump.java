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
}
