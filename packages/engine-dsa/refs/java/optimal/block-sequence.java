class Solution {
    public int solve(int[] a) {
        int n = a.length;
        int[] dp = new int[n + 1];
        for (int i = n - 1; i >= 0; i--) {
            dp[i] = dp[i + 1] + 1;
            long end = (long) i + a[i] + 1;
            if (end <= n) dp[i] = Math.min(dp[i], dp[(int) end]);
        }
        return dp[0];
    }
}
