struct NumMatrix {
    int m, n;
    vector<vector<int>> vals, tree;
    NumMatrix(vector<vector<int>>& matrix) {
        m = matrix.size();
        n = matrix[0].size();
        vals.assign(m, vector<int>(n, 0));
        tree.assign(m + 1, vector<int>(n + 1, 0));
        for (int r = 0; r < m; r++) for (int c = 0; c < n; c++) update(r, c, matrix[r][c]);
    }
    void update(int row, int col, int val) {
        int delta = val - vals[row][col];
        vals[row][col] = val;
        for (int i = row + 1; i <= m; i += i & -i) for (int j = col + 1; j <= n; j += j & -j) tree[i][j] += delta;
    }
    int prefix(int rows, int cols) {
        int t = 0;
        for (int i = rows; i > 0; i -= i & -i) for (int j = cols; j > 0; j -= j & -j) t += tree[i][j];
        return t;
    }
    int sumRegion(int r1, int c1, int r2, int c2) {
        return prefix(r2 + 1, c2 + 1) - prefix(r1, c2 + 1) - prefix(r2 + 1, c1) + prefix(r1, c1);
    }
};

vector<optional<int>> solve(vector<vector<int>>& matrix, vector<Op>& ops) {
    NumMatrix g(matrix);
    vector<optional<int>> out;
    for (auto& o : ops) {
        if (o.op == "update") { g.update(o.a1, o.a2, o.a3); out.push_back(nullopt); }
        else out.push_back(g.sumRegion(o.a1, o.a2, o.a3, *o.a4));
    }
    return out;
}
