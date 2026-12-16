class Solution {
    public int solve(int[] power) {
        int n = power.length, full = 1 << n;
        long[] dp = new long[full];
        java.util.Arrays.fill(dp, -1);
        dp[0] = 0;
        for (int mask = 1; mask < full; mask++) {
            int gain = Integer.bitCount(mask);
            for (int i = 0; i < n; i++)
                if (((mask >> i) & 1) != 0) {
                    long cand = dp[mask ^ (1 << i)] + (power[i] + gain - 1L) / gain;
                    if (dp[mask] == -1 || cand < dp[mask]) dp[mask] = cand;
                }
        }
        return (int) dp[full - 1];
    }
}
