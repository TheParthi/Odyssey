import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int cols = grid[0].length;
        int[] prev = grid[0].clone();
        for (int r = 1; r < grid.length; r++) {
            int[] cur = new int[cols];
            for (int c = 0; c < cols; c++) {
                int best = prev[c];
                if (c > 0) best = Math.min(best, prev[c - 1]);
                if (c < cols - 1) best = Math.min(best, prev[c + 1]);
                cur[c] = grid[r][c] + best;
            }
            prev = cur;
        }
        int ans = Integer.MAX_VALUE;
        for (int v : prev) ans = Math.min(ans, v);
        return ans;
    }
}
