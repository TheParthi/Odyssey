import java.util.*;

class Solution {
    public int solve(int[] strength) {
        int n = strength.length;
        long[] dp = new long[1 << n];
        Arrays.fill(dp, Long.MAX_VALUE);
        dp[0] = 0;
        for (int mask = 0; mask < (1 << n); mask++) {
            if (dp[mask] == Long.MAX_VALUE) continue;
            int placed = Integer.bitCount(mask);
            for (int i = 0; i < n; i++) {
                if (((mask >> i) & 1) == 0) {
                    long cand = dp[mask] + ((long) strength[i] + placed) / (placed + 1);
                    if (cand < dp[mask | (1 << i)]) dp[mask | (1 << i)] = cand;
                }
            }
        }
        return (int) dp[(1 << n) - 1];
    }
}
