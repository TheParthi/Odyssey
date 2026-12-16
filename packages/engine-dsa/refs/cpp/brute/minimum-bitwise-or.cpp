int solve(vector<vector<int>>& grid) {
    int best = INT_MAX;
    function<void(size_t, int)> pick = [&](size_t r, int acc) {
        if (r == grid.size()) {
            best = min(best, acc);
            return;
        }
        for (size_t j = 0; j < grid[r].size(); j++) pick(r + 1, acc | grid[r][j]);
    };
    pick(0, 0);
    return best;
}
