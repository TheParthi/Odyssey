public class Knight extends Piece {
  Knight(String color) {
    super(color, "N", "knight");
  }

  boolean canMove(Board board, int[] from, int[] to) {
    int dx = Math.abs(to[0] - from[0]);
    int dy = Math.abs(to[1] - from[1]);
    return (dx == 1 && dy == 2) || (dx == 2 && dy == 1);
  }
}
