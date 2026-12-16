static long long placeCWB(int n, int k, int i, int bags) {
    const long long MOD = 1000000007LL;
    if (i == n) return bags == k ? 1 : 0;
    long long ways = 0;
    for (int b = 0; b < bags; b++) ways = (ways + placeCWB(n, k, i + 1, bags)) % MOD;
    if (bags < k) ways = (ways + placeCWB(n, k, i + 1, bags + 1)) % MOD;
    return ways;
}

int solve(int n, int k) { return (int)placeCWB(n, k, 0, 0); }
