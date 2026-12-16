class Solution {
    public int solve(int n, int r) {
        long ans = 1, MOD = 1_000_000_007L;
        for (int k = n; k > n - r; k--) ans = ans * k % MOD;
        return (int) ans;
    }
}
