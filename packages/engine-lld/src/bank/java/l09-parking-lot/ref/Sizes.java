/** Spot sizes rank S < M < L. */
public final class Sizes {
  /** The fixed spot sizes, smallest first: the declaration order is the rank. */
  public enum Size { S, M, L }

  private Sizes() {}

  /** The size a layout letter names, or null when it names none. */
  public static Size fromLetter(String letter) {
    for (Size size : Size.values()) if (size.name().equals(letter)) return size;
    return null;
  }

  public static int rank(Size size) {
    return size.ordinal();
  }

  /** A vehicle's size as given in the script; an unknown size ranks -1. */
  public static int rank(String size) {
    Size known = fromLetter(size);
    return known == null ? -1 : rank(known);
  }
}
