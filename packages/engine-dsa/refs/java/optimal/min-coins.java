import java.util.*;

class Solution {
    public int solve(int[] coins, int amount) {
        final int INF = Integer.MAX_VALUE / 2;
        int[] dp = new int[amount + 1];
        Arrays.fill(dp, INF);
        dp[0] = 0;
        for (int c : coins) {
            for (int a = c; a <= amount; a++) dp[a] = Math.min(dp[a], dp[a - c] + 1);
        }
        return dp[amount] >= INF ? -1 : dp[amount];
    }
}
