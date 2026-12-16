import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        if (n < 2) return 0;
        long[][] dp = new long[n][n];
        for (int i = n - 2; i >= 1; i--) {
            for (int j = i + 1; j < n; j++) {
                long best = Long.MAX_VALUE;
                for (int k = i; k < j; k++) {
                    best = Math.min(best, dp[i][k] + dp[k + 1][j] + (long) nums[i - 1] * nums[k] * nums[j]);
                }
                dp[i][j] = best;
            }
        }
        return (int) dp[1][n - 1];
    }
}
