class Solution {
    private static final int MOD = 1000000007;
    private int k, d;

    private int paths(int rest, boolean heavy) {
        if (rest == 0) return heavy ? 1 : 0;
        int ways = 0;
        for (int w = 1; w <= k && w <= rest; w++) ways = (ways + paths(rest - w, heavy || w >= d)) % MOD;
        return ways;
    }

    public int solve(int n, int k, int d) {
        this.k = k;
        this.d = d;
        return paths(n, false);
    }
}
