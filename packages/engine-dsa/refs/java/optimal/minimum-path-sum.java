import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int m = grid.length, n = grid[0].length;
        long[] row = new long[n];
        Arrays.fill(row, Long.MAX_VALUE / 4);
        row[0] = 0;
        for (int r = 0; r < m; r++) {
            row[0] += grid[r][0];
            for (int c = 1; c < n; c++) row[c] = Math.min(row[c], row[c - 1]) + grid[r][c];
        }
        return (int) row[n - 1];
    }
}
