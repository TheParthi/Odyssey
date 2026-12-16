int solve(int n, vector<int>& cuts) {
    int m = cuts.size();
    vector<int> c{0};
    vector<int> sorted = cuts;
    sort(sorted.begin(), sorted.end());
    c.insert(c.end(), sorted.begin(), sorted.end());
    c.push_back(n);
    vector<vector<int>> dp(m + 2, vector<int>(m + 2, 0));
    for (int i = m; i >= 1; i--) {
        for (int j = i; j <= m; j++) {
            int best = INT_MAX;
            for (int p = i; p <= j; p++) {
                best = min(best, c[j + 1] - c[i - 1] + dp[i][p - 1] + dp[p + 1][j]);
            }
            dp[i][j] = best;
        }
    }
    return dp[1][m];
}
