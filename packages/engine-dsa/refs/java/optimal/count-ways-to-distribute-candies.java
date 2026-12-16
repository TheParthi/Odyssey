class Solution {
    public int solve(int n, int k) {
        final long MOD = 1000000007L;
        long[] dp = new long[k + 1];
        dp[0] = 1;
        for (int i = 1; i <= n; i++) {
            for (int j = Math.min(i, k); j >= 1; j--) dp[j] = (dp[j] * j + dp[j - 1]) % MOD;
            dp[0] = 0;
        }
        return (int) dp[k];
    }
}
