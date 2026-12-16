int solve(int a, int b) {
    vector<vector<int>> dp(a + 1, vector<int>(b + 1, 0));
    for (int w = 1; w <= a; w++) {
        for (int h = 1; h <= b; h++) {
            if (w == h) continue;
            int best = w * h;
            for (int x = 1; x < w; x++) best = min(best, 1 + dp[x][h] + dp[w - x][h]);
            for (int y = 1; y < h; y++) best = min(best, 1 + dp[w][y] + dp[w][h - y]);
            dp[w][h] = best;
        }
    }
    return dp[a][b];
}
