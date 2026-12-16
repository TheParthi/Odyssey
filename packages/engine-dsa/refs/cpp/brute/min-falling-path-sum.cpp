static const long long FALL_INF = LLONG_MAX / 4;

static long long fallBest(const vector<vector<int>>& grid, int r, int c) {
    if (c < 0 || c >= (int)grid[0].size()) return FALL_INF;
    if (r == 0) return grid[0][c];
    return grid[r][c] + min({fallBest(grid, r - 1, c - 1), fallBest(grid, r - 1, c), fallBest(grid, r - 1, c + 1)});
}

int solve(vector<vector<int>>& grid) {
    long long answer = FALL_INF;
    for (int c = 0; c < (int)grid[0].size(); c++) answer = min(answer, fallBest(grid, grid.size() - 1, c));
    return (int)answer;
}
