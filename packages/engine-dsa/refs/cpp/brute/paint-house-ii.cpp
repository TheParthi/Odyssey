static long long paintPHB(vector<vector<int>>& c, int i, int prev) {
    if (i == (int)c.size()) return 0;
    long long best = LLONG_MAX / 4;
    int k = c[0].size();
    for (int col = 0; col < k; col++) if (col != prev) best = min(best, c[i][col] + paintPHB(c, i + 1, col));
    return best;
}

int solve(vector<vector<int>>& costs) { return (int)paintPHB(costs, 0, -1); }
