int solve(string& source, string& target) {
    int n = target.size();
    vector<int> dp(n + 1, n + 1);
    dp[0] = 0;
    for (int j = 1; j <= n; j++)
        for (int i = 0; i < j; i++) {
            if (dp[i] > n) continue;
            int p = i;
            for (int q = 0; q < (int)source.size() && p < j; q++) if (source[q] == target[p]) p++;
            if (p == j && dp[i] + 1 < dp[j]) dp[j] = dp[i] + 1;
        }
    return dp[n] > n ? -1 : dp[n];
}
