import java.util.*;

class Solution {
    public int solve(String[][] grid) {
        int m = grid.length, n = grid[0].length;
        int[] colHits = new int[n];
        int rowHits = 0, best = 0;
        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (j == 0 || grid[i][j - 1].equals("W")) {
                    rowHits = 0;
                    for (int k = j; k < n && !grid[i][k].equals("W"); k++) if (grid[i][k].equals("E")) rowHits++;
                }
                if (i == 0 || grid[i - 1][j].equals("W")) {
                    colHits[j] = 0;
                    for (int k = i; k < m && !grid[k][j].equals("W"); k++) if (grid[k][j].equals("E")) colHits[j]++;
                }
                if (grid[i][j].equals("0")) best = Math.max(best, rowHits + colHits[j]);
            }
        }
        return best;
    }
}
