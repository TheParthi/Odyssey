import java.util.*;

class Solution {
    String[] grid;
    int n;
    List<int[]> flood(int sr, int sc) {
        List<int[]> cells = new ArrayList<>();
        cells.add(new int[]{sr, sc});
        boolean[][] seen = new boolean[n][n];
        seen[sr][sc] = true;
        for (int q = 0; q < cells.size(); q++) {
            int r = cells.get(q)[0], c = cells.get(q)[1];
            int[][] nb = {{r + 1, c}, {r - 1, c}, {r, c + 1}, {r, c - 1}};
            for (int[] p : nb) {
                int nr = p[0], nc = p[1];
                if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr].charAt(nc) == '0' && !seen[nr][nc]) {
                    seen[nr][nc] = true;
                    cells.add(new int[]{nr, nc});
                }
            }
        }
        return cells;
    }
    public int solve(String[] grid, int r1, int c1, int r2, int c2) {
        this.grid = grid;
        n = grid.length;
        int best = 2 * n * n;
        List<int[]> from = flood(r1 - 1, c1 - 1), to = flood(r2 - 1, c2 - 1);
        for (int[] a : from) for (int[] b : to) {
            int dr = a[0] - b[0], dc = a[1] - b[1];
            best = Math.min(best, dr * dr + dc * dc);
        }
        return best;
    }
}
