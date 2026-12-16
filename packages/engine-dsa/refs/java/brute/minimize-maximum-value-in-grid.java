import java.util.*;

class Solution {
    public int[][] solve(int[][] grid) {
        int m = grid.length, n = grid[0].length;
        int[][] out = new int[m][n];
        for (int[] row : out) Arrays.fill(row, 1);
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int r = 0; r < m; r++) {
                for (int c = 0; c < n; c++) {
                    for (int k = 0; k < n; k++) {
                        if (grid[r][k] < grid[r][c] && out[r][k] + 1 > out[r][c]) {
                            out[r][c] = out[r][k] + 1;
                            changed = true;
                        }
                    }
                    for (int k = 0; k < m; k++) {
                        if (grid[k][c] < grid[r][c] && out[k][c] + 1 > out[r][c]) {
                            out[r][c] = out[k][c] + 1;
                            changed = true;
                        }
                    }
                }
            }
        }
        return out;
    }
}
