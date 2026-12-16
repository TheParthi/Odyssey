int solve(vector<vector<int>>& grid) {
    int n = grid.size();
    int sum = 0;
    for (int r = 0; r < n; r++)
        for (int c = 0; c < n; c++)
            if (r + c == n - 1) sum += grid[r][c];
    return sum;
}
