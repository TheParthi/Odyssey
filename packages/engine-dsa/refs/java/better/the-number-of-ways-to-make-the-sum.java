import java.util.*;

class Solution {
    static final long MOD = 1000000007L;
    int[] coins = {6, 4, 2, 1};
    long[][] memo;
    long ways(int t, int left) {
        if (t == coins.length) return left == 0 ? 1 : 0;
        if (memo[t][left] != -1) return memo[t][left];
        long total = 0;
        for (int use = 0; use * coins[t] <= left; use++) {
            if (coins[t] == 4 && use > 2) break;
            total = (total + ways(t + 1, left - use * coins[t])) % MOD;
        }
        return memo[t][left] = total;
    }
    public int solve(int n) {
        memo = new long[4][n + 1];
        for (long[] r : memo) Arrays.fill(r, -1);
        return (int) ways(0, n);
    }
}
