public class Point {
  final long x;
  final long y;

  Point(long x, long y) {
    this.x = x;
    this.y = y;
  }

  /** City blocks: Manhattan distance in km. */
  long distance(Point o) {
    return Math.abs(x - o.x) + Math.abs(y - o.y);
  }

  @Override
  public String toString() {
    return "(" + x + "," + y + ")";
  }
}
