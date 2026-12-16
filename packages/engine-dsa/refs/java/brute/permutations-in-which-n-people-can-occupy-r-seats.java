import java.util.*;

class Solution {
    public int solve(int n, int r) {
        final long MOD = 1000000007L;
        long[][] P = new long[n + 1][r + 1];
        for (int i = 0; i <= n; i++) {
            P[i][0] = 1;
            for (int j = 1; j <= Math.min(i, r); j++) P[i][j] = (P[i - 1][j] + j * P[i - 1][j - 1]) % MOD;
        }
        return (int) P[n][r];
    }
}
