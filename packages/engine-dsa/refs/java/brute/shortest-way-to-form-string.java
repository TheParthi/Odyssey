import java.util.*;

class Solution {
    public int solve(String source, String target) {
        int n = target.length();
        int[] dp = new int[n + 1];
        Arrays.fill(dp, n + 1);
        dp[0] = 0;
        for (int j = 1; j <= n; j++)
            for (int i = 0; i < j; i++) {
                if (dp[i] > n) continue;
                int p = i;
                for (int q = 0; q < source.length() && p < j; q++) if (source.charAt(q) == target.charAt(p)) p++;
                if (p == j && dp[i] + 1 < dp[j]) dp[j] = dp[i] + 1;
            }
        return dp[n] > n ? -1 : dp[n];
    }
}
