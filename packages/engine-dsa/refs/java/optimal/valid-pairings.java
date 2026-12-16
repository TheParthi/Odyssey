import java.util.*;

class Solution {
    public int solve(int[][] comp) {
        final int MOD = 1000000007;
        int n = comp.length;
        int full = (1 << n) - 1;
        int[] dp = new int[full + 1];
        dp[0] = 1;
        for (int mask = 0; mask < full; mask++) {
            if (dp[mask] == 0) continue;
            int i = Integer.bitCount(mask);
            for (int j = 0; j < n; j++)
                if (comp[i][j] == 1 && ((mask >> j) & 1) == 0) {
                    int nm = mask | (1 << j);
                    dp[nm] = (dp[nm] + dp[mask]) % MOD;
                }
        }
        return dp[full];
    }
}
