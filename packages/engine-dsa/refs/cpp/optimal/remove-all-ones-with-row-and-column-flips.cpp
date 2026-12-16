bool solve(vector<vector<int>>& grid) {
    auto& top = grid[0];
    for (size_t r = 1; r < grid.size(); r++) {
        bool same = grid[r][0] == top[0];
        for (size_t c = 1; c < top.size(); c++) {
            if ((grid[r][c] == top[c]) != same) return false;
        }
    }
    return true;
}
