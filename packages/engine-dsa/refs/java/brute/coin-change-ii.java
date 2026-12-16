import java.util.*;

class Solution {
    private int[] coins;

    private long f(int i, int rem) {
        if (i == 0) return (rem % coins[0] == 0 ? 1 : 0);
        long r = f(i - 1, rem);
        if (coins[i] <= rem) r += f(i, rem - coins[i]);
        return r;
    }

    public int solve(int[] coins, int amount) {
        this.coins = coins;
        return (int) f(coins.length - 1, amount);
    }
}
