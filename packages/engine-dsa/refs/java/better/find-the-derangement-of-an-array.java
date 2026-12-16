import java.util.*;

class Solution {
    private static final long MOD = 1000000007L;
    private long[] memo;

    public int solve(int n) {
        memo = new long[n + 1];
        Arrays.fill(memo, -1);
        return (int) d(n);
    }

    private long d(int m) {
        if (m == 1) return 0;
        if (m == 2) return 1;
        if (memo[m] != -1) return memo[m];
        memo[m] = (m - 1) * ((d(m - 1) + d(m - 2)) % MOD) % MOD;
        return memo[m];
    }
}
