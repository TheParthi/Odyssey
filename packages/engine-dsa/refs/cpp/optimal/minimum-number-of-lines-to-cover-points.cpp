int solve(vector<vector<int>>& points) {
    int n = points.size(), full = (1 << n) - 1;
    vector<vector<int>> line(n, vector<int>(n, 0));
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            for (int k = 0; k < n; k++)
                if ((long long)(points[j][0] - points[i][0]) * (points[k][1] - points[i][1]) == (long long)(points[j][1] - points[i][1]) * (points[k][0] - points[i][0]))
                    line[i][j] |= 1 << k;
    vector<int> dp(full + 1, 0);
    for (int mask = full - 1; mask >= 0; mask--) {
        int i = 0;
        while (mask & (1 << i)) i++;
        int best = 1;
        if ((mask | (1 << i)) != full) {
            best = n;
            for (int j = i + 1; j < n; j++)
                if (!(mask & (1 << j))) best = min(best, 1 + dp[mask | line[i][j]]);
        }
        dp[mask] = best;
    }
    return dp[0];
}
