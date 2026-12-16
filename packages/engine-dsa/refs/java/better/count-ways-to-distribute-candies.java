import java.util.*;

class Solution {
    static final long MOD = 1000000007L;
    long[][] memo;
    long count(int i, int j) {
        if (i == 0) return j == 0 ? 1 : 0;
        if (j == 0 || j > i) return 0;
        if (memo[i][j] != -1) return memo[i][j];
        return memo[i][j] = (count(i - 1, j) * j + count(i - 1, j - 1)) % MOD;
    }
    public int solve(int n, int k) {
        memo = new long[n + 1][k + 1]; for (long[] r : memo) Arrays.fill(r, -1);
        return (int) count(n, k);
    }
}
