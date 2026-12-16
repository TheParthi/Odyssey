/** Command: a move knows how to undo itself. */
public class Move {
  final Player player;
  final long row;
  final long col;

  Move(Player player, long row, long col) {
    this.player = player;
    this.row = row;
    this.col = col;
  }

  void apply(Board b) {
    b.set(row, col, player.mark);
  }

  void undo(Board b) {
    b.set(row, col, null);
  }
}
