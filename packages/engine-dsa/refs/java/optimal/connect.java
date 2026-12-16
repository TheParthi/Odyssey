import java.util.*;

class Solution {
    static List<int[]> flood(String[] grid, int n, int sr, int sc) {
        List<int[]> cells = new ArrayList<>();
        boolean[][] seen = new boolean[n][n];
        cells.add(new int[] {sr, sc});
        seen[sr][sc] = true;
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        for (int q = 0; q < cells.size(); q++) {
            int[] cur = cells.get(q);
            for (int[] d : dirs) {
                int nr = cur[0] + d[0], nc = cur[1] + d[1];
                if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr].charAt(nc) == '0' && !seen[nr][nc]) {
                    seen[nr][nc] = true;
                    cells.add(new int[] {nr, nc});
                }
            }
        }
        return cells;
    }

    public int solve(String[] grid, int r1, int c1, int r2, int c2) {
        int n = grid.length;
        int best = 2 * n * n;
        List<int[]> from = flood(grid, n, r1 - 1, c1 - 1);
        List<int[]> to = flood(grid, n, r2 - 1, c2 - 1);
        int[][] near = new int[n][n];
        for (int[] row : near) Arrays.fill(row, n);
        for (int[] t : to) near[t[0]][t[1]] = 0;
        for (int r = 0; r < n; r++) {
            for (int c = 1; c < n; c++) near[r][c] = Math.min(near[r][c], near[r][c - 1] + 1);
            for (int c = n - 2; c >= 0; c--) near[r][c] = Math.min(near[r][c], near[r][c + 1] + 1);
        }
        for (int[] f : from)
            for (int nr = 0; nr < n; nr++)
                if (near[nr][f[1]] < n) best = Math.min(best, (f[0] - nr) * (f[0] - nr) + near[nr][f[1]] * near[nr][f[1]]);
        return best;
    }
}
