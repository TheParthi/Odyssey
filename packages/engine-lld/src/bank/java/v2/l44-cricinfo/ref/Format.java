public final class Format {
  private Format() {}

  static String oversText(long balls) {
    return balls % 6 == 0 ? String.valueOf(balls / 6) : (balls / 6) + "." + (balls % 6);
  }

  static String runsText(long n) {
    return n == 0 ? "no run" : n == 1 ? "1 run" : n == 4 ? "FOUR" : n == 6 ? "SIX" : n + " runs";
  }
}
