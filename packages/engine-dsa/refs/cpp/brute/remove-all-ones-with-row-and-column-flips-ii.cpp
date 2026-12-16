int fewest(const vector<vector<int>>& g) {
    int m = g.size(), n = g[0].size(), best = -1;
    for (int i = 0; i < m; i++) for (int j = 0; j < n; j++) {
        if (g[i][j] == 1) {
            vector<vector<int>> h(g);
            for (int r = 0; r < m; r++) for (int c = 0; c < n; c++) if (r == i || c == j) h[r][c] = 0;
            int sub = 1 + fewest(h);
            if (best == -1 || sub < best) best = sub;
        }
    }
    return best == -1 ? 0 : best;
}

int solve(vector<vector<int>>& grid) {
    return fewest(grid);
}
