class Solution {
    public int solve(int n) {
        final long MOD = 1_000_000_007L;
        long total = 0, next = 1;
        for (int i = 1; i <= n; i++) {
            long p = 1;
            for (int t = 0; t < i; t++) { p = p * next % MOD; next++; }
            total = (total + p) % MOD;
        }
        return (int) total;
    }
}
