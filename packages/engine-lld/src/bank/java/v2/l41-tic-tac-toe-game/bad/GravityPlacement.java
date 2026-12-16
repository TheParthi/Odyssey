// Planted bug: in gravity mode the bot still considers every free cell, so it can place a piece in mid-air.
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class GravityPlacement implements Placement {
  // The piece falls to the lowest free row of its column; null when the column is full.
  public long[] place(Board board, long row, long col) {
    if (!board.inside(0, col)) return new long[] { row, col };
    for (long r = board.n - 1; r >= 0; r -= 1) if (board.at(r, col) == null) return new long[] { r, col };
    return null;
  }

  public List<long[]> playable(Board board) {
    if (board != null) return board.free();
    List<long[]> out = new ArrayList<>();
    for (long c = 0; c < board.n; c += 1) {
      long[] cell = place(board, 0, c);
      if (cell != null) out.add(cell);
    }
    Collections.sort(out, (a, b) -> a[0] != b[0] ? Long.compare(a[0], b[0]) : Long.compare(a[1], b[1]));
    return out;
  }

  public String label() {
    return " (gravity)";
  }
}
