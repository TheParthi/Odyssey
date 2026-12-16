class Solution {
    public int solve(int n, int m, int k) {
        final long MOD = 1000000007L;
        long evens = m / 2, odds = m - evens;
        long[] eo = new long[k + 1], ee = new long[k + 1];
        eo[0] = odds; ee[0] = evens;
        for (int i = 1; i < n; i++) {
            long[] no = new long[k + 1], ne = new long[k + 1];
            for (int j = 0; j <= k; j++) {
                no[j] = (eo[j] + ee[j]) % MOD * odds % MOD;
                ne[j] = eo[j] * evens % MOD;
                if (j > 0) ne[j] = (ne[j] + ee[j - 1] * evens) % MOD;
            }
            eo = no; ee = ne;
        }
        return (int) ((eo[k] + ee[k]) % MOD);
    }
}
