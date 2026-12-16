import java.util.ArrayList;
import java.util.List;

public class Board {
  final int n;
  private final String[][] cells;

  Board(int n) {
    this.n = n;
    this.cells = new String[n][n];
  }

  String at(long r, long c) {
    if (!inside(r, c)) return null;
    return cells[(int) r][(int) c];
  }

  boolean inside(long r, long c) {
    return r >= 0 && c >= 0 && r < n && c < n;
  }

  void set(long r, long c, String mark) {
    if (r >= 0 && r < n && c >= 0 && c < n) cells[(int) r][(int) c] = mark;
  }

  // Only lines through the last move can have just become a win: check 4 directions from it.
  boolean wins(long r, long c, String mark, long k) {
    int[][] dirs = { { 0, 1 }, { 1, 0 }, { 1, 1 }, { 1, -1 } };
    for (int[] d : dirs) {
      int count = 1;
      for (int s = 1; s >= -1; s -= 2) {
        for (long i = 1; inside(r + s * d[0] * i, c + s * d[1] * i) && mark.equals(at(r + s * d[0] * i, c + s * d[1] * i)); i += 1) count += 1;
      }
      if (count >= k) return true;
    }
    return false;
  }

  List<long[]> free() {
    List<long[]> out = new ArrayList<>();
    for (int r = 0; r < n; r += 1) for (int c = 0; c < n; c += 1) if (cells[r][c] == null) out.add(new long[] { r, c });
    return out;
  }

  String render() {
    StringBuilder b = new StringBuilder();
    for (int r = 0; r < n; r += 1) {
      if (r > 0) b.append('/');
      for (int c = 0; c < n; c += 1) b.append(cells[r][c] == null ? "." : cells[r][c]);
    }
    return b.toString();
  }
}
