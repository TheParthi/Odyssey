import java.util.*;

class Solution {
    public int solve(int[] perm) {
        final long MOD = 1000000007L;
        int n = perm.length;
        long[] fact = new long[n + 1];
        fact[0] = 1;
        for (int i = 1; i <= n; i++) fact[i] = fact[i - 1] * i % MOD;
        long rank = 0;
        for (int i = 0; i < n; i++) {
            long smaller = 0;
            for (int j = i + 1; j < n; j++) {
                if (perm[j] < perm[i]) smaller++;
            }
            rank = (rank + smaller * fact[n - 1 - i]) % MOD;
        }
        return (int) rank;
    }
}
