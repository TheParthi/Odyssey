// Planted bug: the archbishop checks the bishop diagonal without the clear-path test, so it can jump over pieces diagonally.
/** A variant piece: moves as a bishop or as a knight. */
public class Archbishop extends Piece {
  Archbishop(String color) {
    super(color, "A", "archbishop");
  }

  boolean canMove(Board board, int[] from, int[] to) {
    return Math.abs(to[0] - from[0]) == Math.abs(to[1] - from[1]) || new Knight(color).canMove(board, from, to);
  }
}
