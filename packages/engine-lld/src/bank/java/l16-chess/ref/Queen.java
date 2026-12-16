public class Queen extends Piece {
  Queen(String color) {
    super(color, "Q", "queen");
  }

  boolean canMove(Board board, int[] from, int[] to) {
    boolean straight = from[0] == to[0] || from[1] == to[1];
    boolean diagonal = Math.abs(to[0] - from[0]) == Math.abs(to[1] - from[1]);
    return (straight || diagonal) && board.pathClear(from, to);
  }
}
