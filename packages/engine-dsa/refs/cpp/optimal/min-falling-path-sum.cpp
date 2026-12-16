int solve(vector<vector<int>>& grid) {
    int cols = grid[0].size();
    vector<int> prev = grid[0];
    for (size_t r = 1; r < grid.size(); r++) {
        vector<int> cur(cols);
        for (int c = 0; c < cols; c++) {
            int best = prev[c];
            if (c > 0) best = min(best, prev[c - 1]);
            if (c < cols - 1) best = min(best, prev[c + 1]);
            cur[c] = grid[r][c] + best;
        }
        prev = cur;
    }
    return *min_element(prev.begin(), prev.end());
}
