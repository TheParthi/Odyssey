import java.util.*;

class Solution {
    public int solve(int n) {
        long total = (long) n * (n + 1) / 2;
        if (total % 2 != 0) return 0;
        int target = (int) (total / 2);
        final long MOD = 1000000007L;
        long[] dp = new long[target + 1];
        dp[0] = 1;
        for (int x = 1; x < n; x++)
            for (int s = target; s >= x; s--) dp[s] = (dp[s] + dp[s - x]) % MOD;
        return (int) dp[target];
    }
}
