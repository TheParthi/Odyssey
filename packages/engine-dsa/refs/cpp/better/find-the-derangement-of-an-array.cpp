static long long derangeMemo(int m, vector<long long>& memo) {
    const long long MOD = 1000000007LL;
    if (m == 1) return 0;
    if (m == 2) return 1;
    if (memo[m] != -1) return memo[m];
    memo[m] = (long long)(m - 1) * ((derangeMemo(m - 1, memo) + derangeMemo(m - 2, memo)) % MOD) % MOD;
    return memo[m];
}

int solve(int n) {
    vector<long long> memo(n + 1, -1);
    return (int)derangeMemo(n, memo);
}
