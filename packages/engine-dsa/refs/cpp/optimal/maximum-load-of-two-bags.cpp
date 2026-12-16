int solve(vector<int>& weights, int w1, int w2) {
    vector<vector<bool>> can(w1 + 1, vector<bool>(w2 + 1, false));
    can[0][0] = true;
    for (int wt : weights) {
        auto prev = can;
        for (int x = 0; x <= w1; x++) for (int y = 0; y <= w2; y++)
            can[x][y] = prev[x][y] || (x >= wt && prev[x - wt][y]) || (y >= wt && prev[x][y - wt]);
    }
    int ans = 0;
    for (int x = 0; x <= w1; x++) for (int y = 0; y <= w2; y++) if (can[x][y]) ans = max(ans, x + y);
    return ans;
}
