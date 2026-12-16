public class Bishop extends Piece {
  Bishop(String color) {
    super(color, "B", "bishop");
  }

  boolean canMove(Board board, int[] from, int[] to) {
    return Math.abs(to[0] - from[0]) == Math.abs(to[1] - from[1]) && board.pathClear(from, to);
  }
}
