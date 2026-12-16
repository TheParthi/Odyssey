import java.util.*;

class Solution {
    public boolean solve(int[][] grid) {
        int m = grid.length, n = grid[0].length;
        for (int mask = 0; mask < (1 << n); mask++) {
            boolean good = true;
            for (int r = 0; r < m && good; r++) {
                int first = grid[r][0] ^ (mask & 1);
                for (int c = 1; c < n; c++) if ((grid[r][c] ^ ((mask >> c) & 1)) != first) good = false;
            }
            if (good) return true;
        }
        return false;
    }
}
