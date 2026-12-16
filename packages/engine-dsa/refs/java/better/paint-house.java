import java.util.*;

class Solution {
    private int[][] costs;
    private long[][] memo;

    public int solve(int[][] costs) {
        this.costs = costs;
        memo = new long[costs.length][4];
        for (long[] row : memo) Arrays.fill(row, -1);
        return (int) paint(0, -1);
    }

    private long paint(int i, int prev) {
        if (i == costs.length) return 0;
        if (memo[i][prev + 1] != -1) return memo[i][prev + 1];
        long best = Long.MAX_VALUE;
        for (int c = 0; c < 3; c++)
            if (c != prev) best = Math.min(best, costs[i][c] + paint(i + 1, c));
        memo[i][prev + 1] = best;
        return best;
    }
}
