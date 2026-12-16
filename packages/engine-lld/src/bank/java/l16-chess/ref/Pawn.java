public class Pawn extends Piece {
  Pawn(String color) {
    super(color, "", "pawn");
  }

  boolean canMove(Board board, int[] from, int[] to) {
    int dir = color.equals("white") ? 1 : -1;
    int start = color.equals("white") ? 1 : 6;
    int dx = to[0] - from[0];
    int dy = to[1] - from[1];
    Piece target = board.at(to);
    // Straight moves need empty squares; diagonal moves need an enemy to capture.
    if (dx == 0 && dy == dir) return target == null;
    if (dx == 0 && dy == 2 * dir && from[1] == start) return target == null && board.at(new int[] {from[0], from[1] + dir}) == null;
    return Math.abs(dx) == 1 && dy == dir && target != null && !target.color.equals(color);
  }
}
