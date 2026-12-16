import java.util.*;

class Solution {
    public int solve(int[] price) {
        int n = price.length;
        int[] dp = new int[n + 1];
        for (int len = 1; len <= n; len++) {
            for (int cap = len; cap <= n; cap++) dp[cap] = Math.max(dp[cap], dp[cap - len] + price[len - 1]);
        }
        return dp[n];
    }
}
