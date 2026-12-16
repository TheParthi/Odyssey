int solve(int n) {
    vector<int> dp(n + 1, 0);
    for (int v = 1; v <= n; v++) {
        int best = INT_MAX, x = v;
        while (x > 0) {
            int d = x % 10;
            x /= 10;
            if (d > 0) best = min(best, dp[v - d] + 1);
        }
        dp[v] = best;
    }
    return dp[n];
}
