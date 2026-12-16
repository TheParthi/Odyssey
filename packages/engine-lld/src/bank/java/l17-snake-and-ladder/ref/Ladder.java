public class Ladder extends Jump {
  Ladder(long start, long end) {
    super(start, end, "ladder");
  }

  String wrongWay() {
    return end <= start ? "Ladder at " + start + " must go up" : null;
  }
}
