import java.util.*;

class Solution {
    private static final int INF = 1000000000;
    private int[] coins;
    private int[][] memo;

    private int f(int i, int rem) {
        if (i == 0) return rem % coins[0] == 0 ? rem / coins[0] : INF;
        if (memo[i][rem] != -1) return memo[i][rem];
        int best = f(i - 1, rem);
        if (coins[i] <= rem) best = Math.min(best, 1 + f(i, rem - coins[i]));
        return memo[i][rem] = best;
    }

    public int solve(int[] coins, int amount) {
        this.coins = coins;
        memo = new int[coins.length][amount + 1];
        for (int[] row : memo) Arrays.fill(row, -1);
        int out = f(coins.length - 1, amount);
        return out >= INF ? -1 : out;
    }
}
