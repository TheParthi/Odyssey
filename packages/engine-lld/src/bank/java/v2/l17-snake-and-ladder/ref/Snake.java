public class Snake extends Jump {
  Snake(long start, long end) {
    super(start, end, "snake");
  }

  String wrongWay() {
    return end >= start ? "Snake at " + start + " must go down" : null;
  }
}
