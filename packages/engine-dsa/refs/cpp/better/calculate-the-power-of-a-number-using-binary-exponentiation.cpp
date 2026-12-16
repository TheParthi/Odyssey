static long long powerBEM(long long base, long long e) {
    const long long MOD = 1000000007LL;
    if (e == 0) return 1;
    long long half = powerBEM(base, e / 2);
    long long sq = half * half % MOD;
    if (e % 2 == 1) return sq * base % MOD;
    return sq;
}

int solve(int x, int n) { return (int)powerBEM(x % 1000000007LL, n); }
