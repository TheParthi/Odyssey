import java.util.*;

class Solution {
    private int[] prices;
    private int[][][] memo;

    private int best(int day, int own, int left) {
        if (day >= prices.length || left == 0) return 0;
        if (memo[day][own][left] != -1) return memo[day][own][left];
        int skip = best(day + 1, own, left);
        int act = own == 1 ? prices[day] + best(day + 1, 0, left - 1) : -prices[day] + best(day + 1, 1, left);
        return memo[day][own][left] = Math.max(skip, act);
    }

    public int solve(int[] prices, int k) {
        this.prices = prices;
        memo = new int[prices.length][2][k + 1];
        for (int[][] a : memo) for (int[] b : a) Arrays.fill(b, -1);
        return best(0, 0, k);
    }
}
