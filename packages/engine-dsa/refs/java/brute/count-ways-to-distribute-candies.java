class Solution {
    static final long MOD = 1000000007L;
    int n, k;
    long place(int i, int bags) {
        if (i == n) return bags == k ? 1 : 0;
        long ways = 0;
        for (int b = 0; b < bags; b++) ways = (ways + place(i + 1, bags)) % MOD;
        if (bags < k) ways = (ways + place(i + 1, bags + 1)) % MOD;
        return ways;
    }
    public int solve(int n, int k) { this.n = n; this.k = k; return (int) place(0, 0); }
}
