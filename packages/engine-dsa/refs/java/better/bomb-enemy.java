import java.util.*;

class Solution {
    public int solve(String[][] grid) {
        int m = grid.length, n = grid[0].length;
        int[][] row = new int[m][n], col = new int[m][n];
        int best = 0;
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++) {
                if (grid[i][j].equals("W")) continue;
                int e = grid[i][j].equals("E") ? 1 : 0;
                row[i][j] = (j > 0 ? row[i][j - 1] : 0) + e;
                col[i][j] = (i > 0 ? col[i - 1][j] : 0) + e;
            }
        for (int i = m - 1; i >= 0; i--)
            for (int j = n - 1; j >= 0; j--) {
                if (grid[i][j].equals("W")) continue;
                if (j + 1 < n && !grid[i][j + 1].equals("W")) row[i][j] = row[i][j + 1];
                if (i + 1 < m && !grid[i + 1][j].equals("W")) col[i][j] = col[i + 1][j];
                if (grid[i][j].equals("0")) best = Math.max(best, row[i][j] + col[i][j]);
            }
        return best;
    }
}
