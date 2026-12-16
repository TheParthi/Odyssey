class Solution {
    static final long MOD = 1000000007L;
    int n, m, k;
    long build(int i, int prev, int pairs) {
        if (i == n) return pairs == k ? 1 : 0;
        long count = 0;
        for (int x = 1; x <= m; x++) {
            int both = i > 0 && prev % 2 == 0 && x % 2 == 0 ? 1 : 0;
            count = (count + build(i + 1, x, pairs + both)) % MOD;
        }
        return count;
    }
    public int solve(int n, int m, int k) { this.n = n; this.m = m; this.k = k; return (int) build(0, 0, 0); }
}
