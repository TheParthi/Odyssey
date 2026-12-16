import java.util.*;

class Solution {
    int[][] grid; boolean[][] seen; List<int[]> path = new ArrayList<>(); int m, n;
    static final int[][] MOVES = { { -1, 0 }, { 0, -1 }, { 0, 1 }, { 1, 0 } };
    public int[][] solve(int[][] grid) {
        this.grid = grid; m = grid.length; n = grid[0].length; seen = new boolean[m][n];
        for (int r = 0; r < m; r++) for (int c = 0; c < n; c++) if (walk(r, c, 1)) return path.toArray(new int[0][]);
        return new int[0][];
    }
    boolean walk(int r, int c, int next) {
        int v = grid[r][c];
        if (v != 0 && v != next) return false;
        seen[r][c] = true;
        path.add(new int[] { r, c });
        int want = v == 0 ? next : next + 1;
        if (path.size() == m * n) return true;
        for (int[] d : MOVES) {
            int nr = r + d[0], nc = c + d[1];
            if (nr < 0 || nr >= m || nc < 0 || nc >= n || seen[nr][nc]) continue;
            if (walk(nr, nc, want)) return true;
        }
        seen[r][c] = false;
        path.remove(path.size() - 1);
        return false;
    }
}
