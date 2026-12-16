static int bestInv(vector<vector<int>>& g, vector<bool>& taken, int i) {
    int m = g.size(), n = g[0].size();
    if (i == m) return 0;
    int most = bestInv(g, taken, i + 1);
    for (int j = 0; j < n; j++) {
        if (g[i][j] == 1 && !taken[j]) {
            taken[j] = true;
            most = max(most, 1 + bestInv(g, taken, i + 1));
            taken[j] = false;
        }
    }
    return most;
}

int solve(vector<vector<int>>& grid) {
    vector<bool> taken(grid[0].size(), false);
    return bestInv(grid, taken, 0);
}
