int solve(int n) {
    const long long MOD = 1000000007LL;
    long long prev2 = 1, prev1 = 0;
    for (long long m = 2; m <= n; m++) {
        long long cur = (m - 1) * ((prev1 + prev2) % MOD) % MOD;
        prev2 = prev1;
        prev1 = cur;
    }
    return (int)prev1;
}
