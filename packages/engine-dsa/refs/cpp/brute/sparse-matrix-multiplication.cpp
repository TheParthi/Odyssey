vector<vector<int>> solve(vector<vector<int>>& mat1, vector<vector<int>>& mat2) {
    int m = mat1.size(), k = mat2.size(), n = mat2[0].size();
    vector<vector<int>> ans(m, vector<int>(n, 0));
    for (int i = 0; i < m; i++)
        for (int j = 0; j < n; j++)
        for (int p = 0; p < k; p++) ans[i][j] += mat1[i][p] * mat2[p][j];
    return ans;
}
