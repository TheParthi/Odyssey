import java.util.*;

class Solution {
    private int[] coins;
    private long[][] memo;

    private long f(int i, int rem) {
        if (i == 0) return (rem % coins[0] == 0 ? 1 : 0);
        if (memo[i][rem] != -1) return memo[i][rem];
        long r = f(i - 1, rem);
        if (coins[i] <= rem) r += f(i, rem - coins[i]);
        return memo[i][rem] = r;
    }

    public int solve(int[] coins, int amount) {
        this.coins = coins;
        int cap = amount;
        memo = new long[coins.length][cap + 1];
        for (long[] row : memo) Arrays.fill(row, -1);
        return (int) f(coins.length - 1, cap);
    }
}
