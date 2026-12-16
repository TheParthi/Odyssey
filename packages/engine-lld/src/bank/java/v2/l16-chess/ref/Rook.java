public class Rook extends Piece {
  Rook(String color) {
    super(color, "R", "rook");
  }

  boolean canMove(Board board, int[] from, int[] to) {
    return (from[0] == to[0] || from[1] == to[1]) && board.pathClear(from, to);
  }
}
