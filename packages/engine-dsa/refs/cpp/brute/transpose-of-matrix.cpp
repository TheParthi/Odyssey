vector<vector<int>> solve(vector<vector<int>>& mat) {
    int n = mat.size(), m = mat[0].size();
    vector<vector<int>> res;
    for (int r = 0; r < m; r++) {
        vector<int> row;
        for (int c = 0; c < n; c++)
            for (int i = 0; i < n; i++)
                for (int j = 0; j < m; j++)
                    if (i == c && j == r) row.push_back(mat[i][j]);
        res.push_back(row);
    }
    return res;
}
