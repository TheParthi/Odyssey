int solve(vector<vector<int>>& grid) {
    vector<pair<int, int>> homes;
    for (size_t r = 0; r < grid.size(); r++) {
        for (size_t c = 0; c < grid[0].size(); c++) {
            if (grid[r][c] == 1) homes.push_back({(int)r, (int)c});
        }
    }
    int best = -1;
    for (size_t r = 0; r < grid.size(); r++) {
        for (size_t c = 0; c < grid[0].size(); c++) {
            int total = 0;
            for (auto& h : homes) total += abs(h.first - (int)r) + abs(h.second - (int)c);
            if (best == -1 || total < best) best = total;
        }
    }
    return best;
}
