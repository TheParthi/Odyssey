/** A portal sends the player to a square chosen by the random source when they land. */
public class Portal extends Jump {
  private final long size;
  private final ScriptedSquares source;

  Portal(long start, long size, ScriptedSquares source) {
    super(start, start, "portal");
    this.size = size;
    this.source = source;
  }

  String wrongWay() {
    return null;
  }

  long destination() {
    double to = source.pick();
    if (to != Math.floor(to) || to < 1 || to > size) {
      String shown = to == Math.floor(to) && !Double.isInfinite(to) ? String.valueOf((long) to) : String.valueOf(to);
      throw new IllegalArgumentException("Portal square " + shown + " is off the board");
    }
    return (long) to;
  }
}
