class Solution {
    public int solve(int numPeople) {
        final long MOD = 1000000007L;
        int h = numPeople / 2;
        long[] dp = new long[h + 1];
        dp[0] = 1;
        for (int i = 1; i <= h; i++)
            for (int a = 0; a < i; a++) dp[i] = (dp[i] + dp[a] * dp[i - 1 - a]) % MOD;
        return (int) dp[h];
    }
}
