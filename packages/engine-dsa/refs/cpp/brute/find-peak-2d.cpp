vector<int> solve(vector<vector<int>>& mat) {
    int n = mat.size(), m = mat[0].size();
    auto at = [&](int r, int c) { return r < 0 || r >= n || c < 0 || c >= m ? -1 : mat[r][c]; };
    for (int r = 0; r < n; r++)
        for (int c = 0; c < m; c++) {
            int v = mat[r][c];
            if (v > at(r - 1, c) && v > at(r + 1, c) && v > at(r, c - 1) && v > at(r, c + 1)) return {r, c};
        }
    return {-1, -1};
}
