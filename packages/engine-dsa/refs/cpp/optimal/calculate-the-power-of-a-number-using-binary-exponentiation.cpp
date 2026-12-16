int solve(int x, int n) {
    const long long MOD = 1000000007LL;
    long long result = 1, base = x % MOD, e = n;
    while (e > 0) {
        if (e % 2 == 1) result = result * base % MOD;
        base = base * base % MOD;
        e /= 2;
    }
    return (int)result;
}
