import java.util.*;

class Solution {
    public int solve(int[] perm) {
        final long MOD = 1000000007L;
        int n = perm.length;
        long[] fact = new long[n + 1];
        fact[0] = 1;
        for (int i = 1; i <= n; i++) fact[i] = fact[i - 1] * i % MOD;
        int[] tree = new int[n + 1];
        long rank = 0;
        for (int i = 0; i < n; i++) {
            int seen = 0;
            for (int p = perm[i] - 1; p > 0; p -= p & -p) seen += tree[p];
            long smaller = perm[i] - 1 - seen;
            rank = (rank + smaller * fact[n - 1 - i]) % MOD;
            for (int p = perm[i]; p <= n; p += p & -p) tree[p]++;
        }
        return (int) rank;
    }
}
