class Solution {
    private static final int MOD = 1000000007;
    private int n, m;
    private int[] arr;

    public int solve(int n, int m, int[] arr) {
        this.n = n;
        this.m = m;
        this.arr = arr;
        return go(0, 0);
    }

    private int go(int i, int prev) {
        if (i == n) return 1;
        int total = 0;
        for (int v = 1; v <= m; v++) {
            if (arr[i] != 0 && v != arr[i]) continue;
            if (i > 0 && Math.abs(v - prev) > 1) continue;
            total = (total + go(i + 1, v)) % MOD;
        }
        return total;
    }
}
