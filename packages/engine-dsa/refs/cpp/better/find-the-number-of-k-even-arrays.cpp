static long long waysKEM(int n, int k, long long evens, long long odds, int i, int lastEven, int left, vector<long long>& memo) {
    const long long MOD = 1000000007LL;
    if (left < 0) return 0;
    if (i == n) return left == 0 ? 1 : 0;
    int key = (i * 2 + lastEven) * (k + 1) + left;
    if (memo[key] != -1) return memo[key];
    long long viaOdd = odds * waysKEM(n, k, evens, odds, i + 1, 0, left, memo) % MOD;
    long long viaEven = evens * waysKEM(n, k, evens, odds, i + 1, 1, left - lastEven, memo) % MOD;
    return memo[key] = (viaOdd + viaEven) % MOD;
}

int solve(int n, int m, int k) {
    long long evens = m / 2, odds = m - evens;
    vector<long long> memo((n + 1) * 2 * (k + 1), -1);
    return (int)waysKEM(n, k, evens, odds, 0, 0, k, memo);
}
