import java.util.*;

class Solution {
    private int[][] costs;

    public int solve(int[][] costs) {
        this.costs = costs;
        return (int) paint(0, -1);
    }

    private long paint(int i, int prev) {
        if (i == costs.length) return 0;
        long best = Long.MAX_VALUE;
        for (int c = 0; c < 3; c++)
            if (c != prev) best = Math.min(best, costs[i][c] + paint(i + 1, c));
        return best;
    }
}
