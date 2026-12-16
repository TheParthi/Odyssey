// Planted bug: undo takes back the last move but leaves the game marked as over.
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class Game {
  private final long k;
  private final List<Player> players;
  private final List<Move> history = new ArrayList<>();
  private long turn = 0;
  private String result = null;
  private final Board board;

  Game(long n, boolean nWhole, long k, boolean kWhole, List<Player> players) {
    this.k = k;
    this.players = players;
    if (!nWhole || n < 3 || !kWhole || k < 3 || k > n) throw new IllegalArgumentException("Need n ≥ 3 and 3 ≤ k ≤ n");
    Set<String> marks = new HashSet<>();
    for (Player p : players) marks.add(p.mark);
    if (players.size() < 2 || marks.size() != players.size()) throw new IllegalArgumentException("Need at least two players with different marks");
    this.board = new Board((int) n);
  }

  Player current() {
    if (players.isEmpty()) throw new IllegalArgumentException("No players");
    return players.get((int) (turn % players.size()));
  }

  String describe() {
    StringBuilder b = new StringBuilder();
    b.append(board.n).append("×").append(board.n).append(", ").append(k).append(" in a row: ");
    for (int i = 0; i < players.size(); i++) {
      if (i > 0) b.append(" vs ");
      b.append(players.get(i).name).append(" (").append(players.get(i).mark).append(")");
    }
    b.append("; ").append(current().name).append(" to move");
    return b.toString();
  }

  String move(long row, long col) {
    if (current().strategy != null) return "refused: it is " + current().name + "'s turn (a bot)";
    return play(row, col, "");
  }

  String bot() {
    Player me = current();
    if (me.strategy == null) return "refused: " + me.name + " is not a bot";
    if (result != null) return "refused: game over";
    List<Player> others = new ArrayList<>();
    for (Player p : players) if (p != me) others.add(p);
    Choice ch = me.strategy.choose(board, me, others, k);
    return play(ch.row, ch.col, " [" + ch.why + "]");
  }

  String undo() {
    if (history.isEmpty()) return "refused: nothing to undo";
    Move last = history.remove(history.size() - 1);
    last.undo(board);
    turn -= 1;
    return "undo " + last.player.name + "'s " + last.player.mark + " at (" + last.row + "," + last.col + "); " + current().name + " to move";
  }

  String render() {
    return board.render();
  }

  String play(long row, long col, String why) {
    if (!board.inside(row, col)) throw new IllegalArgumentException("(" + row + "," + col + ") is off the board");
    if (result != null) return "refused: game over";
    if (board.at(row, col) != null) return "refused: (" + row + "," + col + ") is taken";
    Player p = current();
    Move m = new Move(p, row, col);
    m.apply(board);
    history.add(m);
    turn += 1;
    String head = p.name + " " + p.mark + " at (" + row + "," + col + ")" + why;
    if (board.wins(row, col, p.mark, k)) result = p.name + " wins";
    else if (board.free().isEmpty()) result = "draw";
    return head + "; " + (result != null ? result : current().name + " to move");
  }
}
