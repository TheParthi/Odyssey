import java.util.*;

class Solution {
    int fewest(int[][] g) {
        int m = g.length, n = g[0].length, best = -1;
        for (int i = 0; i < m; i++) for (int j = 0; j < n; j++) {
            if (g[i][j] == 1) {
                int[][] h = new int[m][n];
                for (int r = 0; r < m; r++) for (int c = 0; c < n; c++) h[r][c] = (r == i || c == j) ? 0 : g[r][c];
                int sub = 1 + fewest(h);
                if (best == -1 || sub < best) best = sub;
            }
        }
        return best == -1 ? 0 : best;
    }
    public int solve(int[][] grid) {
        return fewest(grid);
    }
}
