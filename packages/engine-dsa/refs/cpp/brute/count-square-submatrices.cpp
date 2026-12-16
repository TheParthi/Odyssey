int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size(), count = 0;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
            for (int k = 1; r + k <= rows && c + k <= cols; k++) {
                bool full = true;
                for (int i = r; i < r + k; i++)
                    for (int j = c; j < c + k; j++)
                        if (grid[i][j] == 0) full = false;
                if (full) count++;
            }
    return count;
}
