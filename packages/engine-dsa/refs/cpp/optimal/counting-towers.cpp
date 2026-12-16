int solve(int n) {
    const long long MOD = 1000000007LL;
    long long wide = 1, split = 1;
    for (int h = 2; h <= n; h++) {
        long long nw = (2 * wide + split) % MOD;
        long long ns = (wide + 4 * split) % MOD;
        wide = nw; split = ns;
    }
    return (int)((wide + split) % MOD);
}
