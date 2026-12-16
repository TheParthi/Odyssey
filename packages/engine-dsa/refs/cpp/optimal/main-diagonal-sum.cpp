int solve(vector<vector<int>>& grid) {
    int sum = 0;
    for (size_t i = 0; i < grid.size(); i++) sum += grid[i][i];
    return sum;
}
