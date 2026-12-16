public final class Levels {
  /** The fixed severities, lowest first: the declaration order is the rank. */
  public enum Level { DEBUG, INFO, WARN, ERROR }

  private Levels() {}

  public static Level parse(String text) {
    for (Level level : Level.values()) if (level.name().equals(text)) return level;
    throw new IllegalArgumentException("Unknown level " + text);
  }

  public static int rank(Level level) {
    return level.ordinal();
  }
}
