import java.util.*;

class Solution {
    public int solve(int n) {
        long[] dp = new long[n + 1];
        for (int i = 1; i <= n; i++) {
            dp[i] = dp[i - 1] + 1;
            for (int j = 1; j + 3 <= i; j++) dp[i] = Math.max(dp[i], dp[j] * (i - j - 1));
        }
        return (int) dp[n];
    }
}
