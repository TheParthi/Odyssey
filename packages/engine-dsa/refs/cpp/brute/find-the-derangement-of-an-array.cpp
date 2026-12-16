static long long derange(int m) {
    const long long MOD = 1000000007LL;
    if (m == 1) return 0;
    if (m == 2) return 1;
    return (long long)(m - 1) * ((derange(m - 1) + derange(m - 2)) % MOD) % MOD;
}

int solve(int n) {
    return (int)derange(n);
}
