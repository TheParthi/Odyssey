import java.util.*;

class Solution {
    public int solve(int n) {
        final long MOD = 1000000007L;
        int len = (int) ((long) n * (n + 1) / 2);
        long[] all = new long[len];
        for (int k = 1; k <= len; k++) all[k - 1] = k;
        long total = 0;
        int pos = 0;
        for (int i = 1; i <= n; i++) {
            long p = 1;
            for (int t = 0; t < i; t++) { p = p * all[pos] % MOD; pos++; }
            total = (total + p) % MOD;
        }
        return (int) total;
    }
}
