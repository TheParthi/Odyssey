import java.util.*;

class Solution {
    public boolean solve(int[][] grid) {
        int m = grid.length, n = grid[0].length;
        if ((m + n - 1) % 2 == 1) return false;
        int[][] lo = new int[m][n], hi = new int[m][n];
        for (int r = 0; r < m; r++) {
            for (int c = 0; c < n; c++) {
                int v = grid[r][c];
                if (r == 0 && c == 0) {
                    lo[r][c] = v;
                    hi[r][c] = v;
                } else if (r == 0) {
                    lo[r][c] = lo[r][c - 1] + v;
                    hi[r][c] = hi[r][c - 1] + v;
                } else if (c == 0) {
                    lo[r][c] = lo[r - 1][c] + v;
                    hi[r][c] = hi[r - 1][c] + v;
                } else {
                    lo[r][c] = Math.min(lo[r - 1][c], lo[r][c - 1]) + v;
                    hi[r][c] = Math.max(hi[r - 1][c], hi[r][c - 1]) + v;
                }
            }
        }
        int half = (m + n - 1) / 2;
        return lo[m - 1][n - 1] <= half && half <= hi[m - 1][n - 1];
    }
}
