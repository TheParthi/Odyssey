int solve(vector<vector<int>>& workers, vector<vector<int>>& bikes) {
    int n = workers.size(), m = bikes.size();
    const int INF = INT_MAX;
    vector<int> dp(1 << m, INF);
    dp[0] = 0;
    int best = INF;
    for (int mask = 0; mask < (1 << m); mask++) {
        if (dp[mask] == INF) continue;
        int i = __builtin_popcount(mask);
        if (i == n) {
            best = min(best, dp[mask]);
            continue;
        }
        for (int j = 0; j < m; j++) {
            if ((mask & (1 << j)) == 0) {
                int d = abs(workers[i][0] - bikes[j][0]) + abs(workers[i][1] - bikes[j][1]);
                dp[mask | (1 << j)] = min(dp[mask | (1 << j)], dp[mask] + d);
            }
        }
    }
    return best;
}
