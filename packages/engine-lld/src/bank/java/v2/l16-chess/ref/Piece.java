public abstract class Piece {
  final String color;
  final String letter;
  final String title;

  Piece(String color, String letter, String title) {
    this.color = color;
    this.letter = letter;
    this.title = title;
  }

  /** Can this piece move from `from` to `to` by its own movement rules (ignoring check)? Each subclass answers. */
  abstract boolean canMove(Board board, int[] from, int[] to);
}
