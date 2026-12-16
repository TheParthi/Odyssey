int solve(int numPeople) {
    const long long MOD = 1000000007LL;
    int h = numPeople / 2;
    vector<long long> dp(h + 1, 0);
    dp[0] = 1;
    for (int i = 1; i <= h; i++)
        for (int a = 0; a < i; a++) dp[i] = (dp[i] + dp[a] * dp[i - 1 - a]) % MOD;
    return (int)dp[h];
}
