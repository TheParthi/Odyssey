int solve(int x, int n) {
    const long long MOD = 1000000007LL;
    long long base = x % MOD, result = 1;
    for (long long t = 0; t < n; t++) result = result * base % MOD;
    return (int)result;
}
