import java.util.*;

class Solution {
    int[][] grid;
    int m, n, k;
    boolean[][] seen;
    List<int[]> path = new ArrayList<>();
    static final int[][] MOVES = {{-1, 0}, {0, -1}, {0, 1}, {1, 0}};
    boolean walk(int r, int c) {
        seen[r][c] = true;
        path.add(new int[]{r, c});
        if (path.size() == m * n) {
            List<Integer> order = new ArrayList<>();
            for (int[] p : path) if (grid[p[0]][p[1]] != 0) order.add(grid[p[0]][p[1]]);
            boolean ok = order.size() == k;
            for (int i = 0; i < order.size(); i++) if (order.get(i) != i + 1) ok = false;
            if (ok) return true;
        } else {
            for (int[] d : MOVES) {
                int nr = r + d[0], nc = c + d[1];
                if (nr < 0 || nr >= m || nc < 0 || nc >= n || seen[nr][nc]) continue;
                if (walk(nr, nc)) return true;
            }
        }
        seen[r][c] = false;
        path.remove(path.size() - 1);
        return false;
    }
    public int[][] solve(int[][] grid) {
        this.grid = grid;
        m = grid.length; n = grid[0].length;
        for (int[] row : grid) for (int x : row) if (x != 0) k++;
        seen = new boolean[m][n];
        for (int r = 0; r < m; r++) for (int c = 0; c < n; c++) if (walk(r, c)) return path.toArray(new int[0][]);
        return new int[0][];
    }
}
