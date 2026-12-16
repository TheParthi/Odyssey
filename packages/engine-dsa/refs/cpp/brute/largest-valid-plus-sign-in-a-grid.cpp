int solve(int n, vector<vector<int>>& mines) {
    vector<vector<int>> grid(n, vector<int>(n, 1));
    for (auto& m : mines) grid[m[0]][m[1]] = 0;
    int best = 0;
    for (int r = 0; r < n; r++) {
        for (int c = 0; c < n; c++) {
            int k = 0;
            while (r - k >= 0 && r + k < n && c - k >= 0 && c + k < n && grid[r - k][c] == 1 &&
                   grid[r + k][c] == 1 && grid[r][c - k] == 1 && grid[r][c + k] == 1) k++;
            best = max(best, k);
        }
    }
    return best;
}
