/** The piece for a letter (k q r b n p a), or null for an unknown letter. */
public final class Makers {
  private Makers() {}

  static Piece make(String kind, String color) {
    switch (kind) {
      case "k":
        return new King(color);
      case "q":
        return new Queen(color);
      case "r":
        return new Rook(color);
      case "b":
        return new Bishop(color);
      case "n":
        return new Knight(color);
      case "p":
        return new Pawn(color);
      case "a":
        return new Archbishop(color);
      default:
        return null;
    }
  }
}
