vector<int> solve(vector<int>& coins, int maxJump) {
    int n = coins.size();
    const long long INF = LLONG_MAX / 4;
    vector<long long> dp(n, INF);
    vector<int> nxt(n, -1), path;
    if (coins[n - 1] != -1) dp[n - 1] = coins[n - 1];
    for (int i = n - 2; i >= 0; i--) {
        if (coins[i] == -1) continue;
        for (int j = i + 1; j <= min(n - 1, i + maxJump); j++)
            if (dp[j] < INF && dp[j] + coins[i] < dp[i]) { dp[i] = dp[j] + coins[i]; nxt[i] = j; }
    }
    if (dp[0] >= INF) return path;
    for (int i = 0; i != -1; i = nxt[i]) path.push_back(i + 1);
    return path;
}
