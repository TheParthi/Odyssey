import java.util.*;

class Solution {
    public int solve(int n, int c0, int d0, int[][] specials) {
        long[] dp = new long[n + 1];
        for (int j = 0; j <= n; j++) dp[j] = (long) (j / c0) * d0;
        for (int[] s : specials) {
            int most = s[0] / s[1], c = s[2], d = s[3];
            for (int j = n; j >= 0; j--)
                for (int k = 1; k <= most && (long) k * c <= j; k++) dp[j] = Math.max(dp[j], dp[j - k * c] + (long) k * d);
        }
        return (int) dp[n];
    }
}
