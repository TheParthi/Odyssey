import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int n = grid.length;
        int far = n * n + 1;
        int[][] dirs = {{-1, -1}, {-1, 0}, {-1, 1}, {0, -1}, {0, 1}, {1, -1}, {1, 0}, {1, 1}};
        int[][] dist = new int[n][n];
        for (int[] row : dist) Arrays.fill(row, far);
        if (grid[0][0] == 0) dist[0][0] = 1;
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int r = 0; r < n; r++) {
                for (int c = 0; c < n; c++) {
                    if (grid[r][c] == 1) continue;
                    for (int[] d : dirs) {
                        int nr = r + d[0], nc = c + d[1];
                        int near = (nr >= 0 && nc >= 0 && nr < n && nc < n) ? dist[nr][nc] : far;
                        if (near + 1 < dist[r][c]) { dist[r][c] = near + 1; changed = true; }
                    }
                }
            }
        }
        return dist[n - 1][n - 1] == far ? -1 : dist[n - 1][n - 1];
    }
}
