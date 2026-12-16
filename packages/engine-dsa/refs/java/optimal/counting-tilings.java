import java.util.*;

class Solution {
    public int solve(int n, int m) {
        final int MOD = 1000000007;
        int full = 1 << n;
        int[] dp = new int[full];
        dp[0] = 1;
        for (int j = 0; j < m; j++) {
            for (int i = 0; i < n; i++) {
                int[] next = new int[full];
                int bit = 1 << i;
                for (int mask = 0; mask < full; mask++) {
                    if (dp[mask] == 0) continue;
                    if ((mask & bit) != 0) next[mask ^ bit] = (next[mask ^ bit] + dp[mask]) % MOD;
                    else {
                        next[mask | bit] = (next[mask | bit] + dp[mask]) % MOD;
                        if (i + 1 < n && (mask & (bit << 1)) == 0) next[mask | (bit << 1)] = (next[mask | (bit << 1)] + dp[mask]) % MOD;
                    }
                }
                dp = next;
            }
        }
        return dp[0];
    }
}
