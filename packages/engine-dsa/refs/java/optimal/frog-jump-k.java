class Solution {
    public int solve(int[] heights, int k) {
        int n = heights.length;
        long[] dp = new long[n];
        for (int i = 1; i < n; i++) {
            dp[i] = Long.MAX_VALUE;
            for (int j = 1; j <= k && j <= i; j++) {
                dp[i] = Math.min(dp[i], dp[i - j] + Math.abs(heights[i] - heights[i - j]));
            }
        }
        return (int) dp[n - 1];
    }
}
