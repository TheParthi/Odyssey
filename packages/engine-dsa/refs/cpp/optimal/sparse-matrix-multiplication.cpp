static vector<vector<pair<int, int>>> compressRows(const vector<vector<int>>& mat) {
    vector<vector<pair<int, int>>> out;
    for (auto& row : mat) {
        vector<pair<int, int>> list;
        for (int c = 0; c < (int)row.size(); c++) if (row[c] != 0) list.push_back({c, row[c]});
        out.push_back(list);
    }
    return out;
}

vector<vector<int>> solve(vector<vector<int>>& mat1, vector<vector<int>>& mat2) {
    int m = mat1.size(), n = mat2[0].size();
    auto rows1 = compressRows(mat1), rows2 = compressRows(mat2);
    vector<vector<int>> ans(m, vector<int>(n, 0));
    for (int i = 0; i < m; i++) {
        for (auto& [p, a] : rows1[i]) {
            for (auto& [j, b] : rows2[p]) ans[i][j] += a * b;
        }
    }
    return ans;
}
