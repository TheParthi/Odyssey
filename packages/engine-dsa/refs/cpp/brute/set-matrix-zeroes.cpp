vector<vector<int>> solve(vector<vector<int>>& matrix) {
    int m = matrix.size(), n = matrix[0].size();
    vector<vector<int>> copy = matrix;
    for (int i = 0; i < m; i++)
        for (int j = 0; j < n; j++)
            if (matrix[i][j] == 0) {
                for (int c = 0; c < n; c++) copy[i][c] = 0;
                for (int r = 0; r < m; r++) copy[r][j] = 0;
            }
    return copy;
}
