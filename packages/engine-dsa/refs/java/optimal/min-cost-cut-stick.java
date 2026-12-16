import java.util.*;

class Solution {
    public int solve(int n, int[] cuts) {
        int m = cuts.length;
        int[] c = new int[m + 2];
        int[] sorted = cuts.clone();
        Arrays.sort(sorted);
        for (int i = 0; i < m; i++) c[i + 1] = sorted[i];
        c[m + 1] = n;
        int[][] dp = new int[m + 2][m + 2];
        for (int i = m; i >= 1; i--) {
            for (int j = i; j <= m; j++) {
                int best = Integer.MAX_VALUE;
                for (int p = i; p <= j; p++) {
                    best = Math.min(best, c[j + 1] - c[i - 1] + dp[i][p - 1] + dp[p + 1][j]);
                }
                dp[i][j] = best;
            }
        }
        return dp[1][m];
    }
}
