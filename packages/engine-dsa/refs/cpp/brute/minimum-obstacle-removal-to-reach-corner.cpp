int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size(), big = rows * cols;
    vector<vector<int>> dist(rows, vector<int>(cols, big));
    dist[0][0] = 0;
    bool changed = true;
    while (changed) {
        changed = false;
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++) {
                int near = min({r > 0 ? dist[r - 1][c] : big, r + 1 < rows ? dist[r + 1][c] : big,
                                c > 0 ? dist[r][c - 1] : big, c + 1 < cols ? dist[r][c + 1] : big});
                if (near + grid[r][c] < dist[r][c]) { dist[r][c] = near + grid[r][c]; changed = true; }
            }
    }
    return dist[rows - 1][cols - 1];
}
