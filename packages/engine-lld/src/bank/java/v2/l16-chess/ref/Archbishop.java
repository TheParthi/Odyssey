/** A variant piece: moves as a bishop or as a knight. */
public class Archbishop extends Piece {
  Archbishop(String color) {
    super(color, "A", "archbishop");
  }

  boolean canMove(Board board, int[] from, int[] to) {
    return new Bishop(color).canMove(board, from, to) || new Knight(color).canMove(board, from, to);
  }
}
