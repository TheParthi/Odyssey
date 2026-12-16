import java.util.*;

class Solution {
    public int solve(int n, int m, int[] arr) {
        final long MOD = 1000000007L;
        long[] dp = new long[m + 2];
        for (int v = 1; v <= m; v++) if (arr[0] == 0 || arr[0] == v) dp[v] = 1;
        for (int i = 1; i < n; i++) {
            long[] next = new long[m + 2];
            for (int v = 1; v <= m; v++) {
                if (arr[i] != 0 && arr[i] != v) continue;
                next[v] = (dp[v - 1] + dp[v] + dp[v + 1]) % MOD;
            }
            dp = next;
        }
        long total = 0;
        for (int v = 1; v <= m; v++) total = (total + dp[v]) % MOD;
        return (int) total;
    }
}
