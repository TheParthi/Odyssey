class Solution {
    static final long MOD = 1000000007L;
    int[] coins = {6, 4, 2, 1};
    long ways(int t, int left) {
        if (t == coins.length) return left == 0 ? 1 : 0;
        long total = 0;
        for (int use = 0; use * coins[t] <= left; use++) {
            if (coins[t] == 4 && use > 2) break;
            total = (total + ways(t + 1, left - use * coins[t])) % MOD;
        }
        return total;
    }
    public int solve(int n) { return (int) ways(0, n); }
}
