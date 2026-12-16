import java.util.*;

class Solution {
    private int[] prices;
    private int[][] memo;

    private int best(int day, int own) {
        if (day >= prices.length) return 0;
        if (memo[day][own] != -1) return memo[day][own];
        int skip = best(day + 1, own);
        int act = own == 1 ? prices[day] + best(day + 2, 0) : -prices[day] + best(day + 1, 1);
        return memo[day][own] = Math.max(skip, act);
    }

    public int solve(int[] prices) {
        this.prices = prices;
        memo = new int[prices.length][2];
        for (int[] row : memo) Arrays.fill(row, -1);
        return best(0, 0);
    }
}
