import java.util.*;

class Solution {
    public int solve(String a, String b) {
        int n = a.length(), m = b.length();
        int[][] dp = new int[n + 1][m + 1];
        int best = 0;
        for (int i = 1; i <= n; i++) {
            for (int j = 1; j <= m; j++) {
                dp[i][j] = Math.max(0, Math.max(dp[i - 1][j] - 1, dp[i][j - 1] - 1));
                if (a.charAt(i - 1) == b.charAt(j - 1)) dp[i][j] = Math.max(dp[i][j], dp[i - 1][j - 1] + 2);
                best = Math.max(best, dp[i][j]);
            }
        }
        return best;
    }
}
