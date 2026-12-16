vector<vector<int>> solve(vector<vector<int>>& mat) {
    int n = mat.size(), m = mat[0].size();
    vector<vector<int>> res(m, vector<int>(n, 0));
    for (int i = 0; i < n; i++) for (int j = 0; j < m; j++) res[j][i] = mat[i][j];
    return res;
}
