import java.util.List;

/** Chooses a cell for a computer player, with a short reason. */
public class RuleBot {
  private long[] tryMark(Board board, List<long[]> free, String mark, long k) {
    for (long[] cell : free) {
      board.set(cell[0], cell[1], mark);
      boolean w = board.wins(cell[0], cell[1], mark, k);
      board.set(cell[0], cell[1], null);
      if (w) return cell;
    }
    return null;
  }

  Choice choose(Board board, Player me, List<Player> others, long k, List<long[]> cells) {
    List<long[]> free = cells;
    // Priority: win now, else stop an opponent winning next, else the centre, else the first free cell.
    long[] win = tryMark(board, free, me.mark, k);
    if (win != null) return new Choice(win[0], win[1], "win");
    for (Player o : others) {
      long[] block = tryMark(board, free, o.mark, k);
      if (block != null) return new Choice(block[0], block[1], "block");
    }
    long mid = board.n / 2;
    for (long[] cell : free) if (cell[0] == mid && cell[1] == mid) return new Choice(mid, mid, "centre");
    if (free.isEmpty()) throw new IllegalArgumentException("No free cell");
    long[] first = free.get(0);
    return new Choice(first[0], first[1], "first free");
  }
}
