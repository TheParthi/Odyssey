import java.util.*;

class Solution {
    int[][] c; int k; long[][] memo;
    long paint(int i, int prev) {
        if (i == c.length) return 0;
        if (memo[i][prev + 1] != -1) return memo[i][prev + 1];
        long best = Long.MAX_VALUE / 4;
        for (int col = 0; col < k; col++) if (col != prev) best = Math.min(best, c[i][col] + paint(i + 1, col));
        return memo[i][prev + 1] = best;
    }
    public int solve(int[][] costs) {
        c = costs; k = costs[0].length;
        memo = new long[costs.length][k + 1]; for (long[] r : memo) Arrays.fill(r, -1);
        return (int) paint(0, -1);
    }
}
