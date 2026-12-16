static int collectNFB(vector<vector<int>>& g, int r, int a, int b) {
    int rows = g.size(), cols = g[0].size();
    if (a < 0 || a >= cols || b < 0 || b >= cols) return -1;
    int here = a == b ? g[r][a] : g[r][a] + g[r][b];
    if (r == rows - 1) return here;
    int best = -1;
    for (int da = -1; da <= 1; da++) for (int db = -1; db <= 1; db++) best = max(best, collectNFB(g, r + 1, a + da, b + db));
    return here + best;
}

int solve(vector<vector<int>>& grid) { return collectNFB(grid, 0, 0, (int)grid[0].size() - 1); }
