int solve(vector<vector<int>>& flights, vector<vector<int>>& days) {
    int n = flights.size(), k = days[0].size();
    vector<int> dp(n, 0);
    for (int week = k - 1; week >= 0; week--) {
        vector<int> cur(n, 0);
        for (int city = 0; city < n; city++)
            for (int nx = 0; nx < n; nx++)
                if (nx == city || flights[city][nx] == 1) cur[city] = max(cur[city], days[nx][week] + dp[nx]);
        dp = cur;
    }
    return dp[0];
}
