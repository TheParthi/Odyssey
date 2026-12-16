int solve(int n) {
    const long long MOD = 1000000007LL;
    long long total = 0, next = 1;
    for (int i = 1; i <= n; i++) {
        long long p = 1;
        for (int t = 0; t < i; t++) { p = p * next % MOD; next++; }
        total = (total + p) % MOD;
    }
    return (int)total;
}
