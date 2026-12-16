class Solution {
    public int solve(int n) {
        final long MOD = 1000000007L;
        long[] dp = new long[n + 1];
        dp[0] = 1;
        for (int coin : new int[] {1, 2, 6})
            for (int s = coin; s <= n; s++) dp[s] = (dp[s] + dp[s - coin]) % MOD;
        long ans = dp[n];
        if (n >= 4) ans = (ans + dp[n - 4]) % MOD;
        if (n >= 8) ans = (ans + dp[n - 8]) % MOD;
        return (int) ans;
    }
}
