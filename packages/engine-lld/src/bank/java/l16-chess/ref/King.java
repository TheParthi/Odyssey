public class King extends Piece {
  King(String color) {
    super(color, "K", "king");
  }

  boolean canMove(Board board, int[] from, int[] to) {
    return Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1])) == 1;
  }
}
