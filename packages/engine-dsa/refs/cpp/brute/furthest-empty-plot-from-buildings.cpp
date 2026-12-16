int solve(vector<vector<int>>& grid) {
    int n = grid.size(), best = -1;
    for (int r = 0; r < n; r++)
        for (int c = 0; c < n; c++)
            if (grid[r][c] == 0) {
                int near = INT_MAX;
                for (int br = 0; br < n; br++)
                    for (int bc = 0; bc < n; bc++)
                        if (grid[br][bc] == 1) near = min(near, abs(r - br) + abs(c - bc));
                if (near != INT_MAX) best = max(best, near);
            }
    return best;
}
