class Solution {
    private static final long MOD = 1000000007L;
    private int n;

    public int solve(int n) {
        this.n = n;
        return (int) ((go(1, true) + go(1, false)) % MOD);
    }

    private long go(int layer, boolean wide) {
        if (layer == n) return 1;
        long toWide = go(layer + 1, true);
        long toSplit = go(layer + 1, false);
        if (wide) return (2 * toWide + toSplit) % MOD;
        return (toWide + 4 * toSplit) % MOD;
    }
}
