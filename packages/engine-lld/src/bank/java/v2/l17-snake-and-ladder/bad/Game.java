// Planted bug: the game reads the jump's stored end instead of asking it, so a portal leaves the player where they landed.
import java.util.List;

public class Game {
  private final Board board;
  private final List<Player> players;
  private final ScriptedDice dice;
  private long turnIndex = 0;
  private Player winner = null;

  Game(Board board, List<Player> players, ScriptedDice dice) {
    this.board = board;
    this.players = players;
    this.dice = dice;
    if (players.size() < 2) throw new IllegalArgumentException("At least two players");
  }

  String playTurn() {
    if (winner != null) return "refused: game over";
    Player p = players.get((int) (turnIndex % players.size()));
    turnIndex += 1;
    long rolled = dice.roll();
    long from = p.position;
    long target = from + rolled;
    // Exact finish: overshooting the last square wastes the turn.
    if (target > board.size) return p.name + " rolls " + rolled + ": " + from + " stays (needs " + (board.size - from) + ")";
    p.position = target;
    String line = p.name + " rolls " + rolled + ": " + from + "→" + target;
    Jump jump = board.jumpAt(target);
    if (jump != null) {
      p.position = jump.end;
      line += ", " + jump.kind + " to " + p.position;
    }
    if (p.position == board.size) {
      winner = p;
      line += " and wins";
    }
    return line;
  }
}
