static const long long FALL_INF = LLONG_MAX / 4;

static long long fallBest(const vector<vector<int>>& grid, vector<vector<long long>>& memo, vector<vector<bool>>& done, int r, int c) {
    if (c < 0 || c >= (int)grid[0].size()) return FALL_INF;
    if (r == 0) return grid[0][c];
    if (done[r][c]) return memo[r][c];
    done[r][c] = true;
    return memo[r][c] = grid[r][c] + min({fallBest(grid, memo, done, r - 1, c - 1), fallBest(grid, memo, done, r - 1, c), fallBest(grid, memo, done, r - 1, c + 1)});
}

int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    vector<vector<long long>> memo(rows, vector<long long>(cols, 0));
    vector<vector<bool>> done(rows, vector<bool>(cols, false));
    long long answer = FALL_INF;
    for (int c = 0; c < cols; c++) answer = min(answer, fallBest(grid, memo, done, rows - 1, c));
    return (int)answer;
}
