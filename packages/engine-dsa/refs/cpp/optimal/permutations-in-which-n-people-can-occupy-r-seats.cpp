int solve(int n, int r) {
    long long ans = 1, MOD = 1000000007LL;
    for (int k = n; k > n - r; k--) ans = ans * k % MOD;
    return (int)ans;
}
