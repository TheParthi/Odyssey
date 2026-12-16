int solve(vector<vector<int>>& grid) {
    int n = grid.size(), sum = 0;
    for (int i = 0; i < n; i++) sum += grid[i][n - 1 - i];
    return sum;
}
