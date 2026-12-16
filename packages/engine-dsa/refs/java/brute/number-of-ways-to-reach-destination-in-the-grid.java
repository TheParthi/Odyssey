class Solution {
    static final long MOD = 1000000007L;
    int n, m; int[] dest;
    long walk(int r, int c, int left) {
        if (left == 0) return r == dest[0] && c == dest[1] ? 1 : 0;
        long ways = 0;
        for (int col = 1; col <= m; col++) if (col != c) ways = (ways + walk(r, col, left - 1)) % MOD;
        for (int row = 1; row <= n; row++) if (row != r) ways = (ways + walk(row, c, left - 1)) % MOD;
        return ways;
    }
    public int solve(int n, int m, int k, int[] source, int[] dest) { this.n = n; this.m = m; this.dest = dest; return (int) walk(source[0], source[1], k); }
}
