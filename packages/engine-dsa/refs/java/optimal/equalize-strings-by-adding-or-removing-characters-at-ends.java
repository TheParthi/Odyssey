import java.util.*;

class Solution {
    public int solve(String initial, String target) {
        int m = initial.length(), n = target.length();
        int[][] dp = new int[m + 1][n + 1];
        int best = 0;
        for (int i = 1; i <= m; i++)
            for (int j = 1; j <= n; j++)
                if (initial.charAt(i - 1) == target.charAt(j - 1)) {
                    dp[i][j] = dp[i - 1][j - 1] + 1;
                    best = Math.max(best, dp[i][j]);
                }
        return m + n - 2 * best;
    }
}
