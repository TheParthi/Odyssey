int solve(int n) {
    const int MOD = 1000000007;
    vector<int> dp(n + 1, 0);
    dp[0] = 1;
    for (int s = 1; s <= n; s++) {
        int total = 0;
        for (int face = 1; face <= 6 && face <= s; face++) total = (total + dp[s - face]) % MOD;
        dp[s] = total;
    }
    return dp[n];
}
