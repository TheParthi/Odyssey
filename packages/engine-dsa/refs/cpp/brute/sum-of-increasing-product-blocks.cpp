int solve(int n) {
    const long long MOD = 1000000007LL;
    long long len = (long long)n * (n + 1) / 2;
    vector<long long> all;
    for (long long k = 1; k <= len; k++) all.push_back(k);
    long long total = 0;
    size_t pos = 0;
    for (int i = 1; i <= n; i++) {
        long long p = 1;
        for (int t = 0; t < i; t++) { p = p * all[pos] % MOD; pos++; }
        total = (total + p) % MOD;
    }
    return (int)total;
}
