struct RowPrefixGrid {
    vector<vector<int>> cells;
    vector<vector<int>> pre;
    RowPrefixGrid(vector<vector<int>>& matrix) : cells(matrix) {
        pre.resize(cells.size());
        for (size_t r = 0; r < cells.size(); r++) {
            pre[r].assign(cells[r].size() + 1, 0);
            rebuild((int)r, 0);
        }
    }
    void rebuild(int r, int from) {
        for (int c = from; c < (int)cells[r].size(); c++) pre[r][c + 1] = pre[r][c] + cells[r][c];
    }
    void update(int row, int col, int val) {
        cells[row][col] = val;
        rebuild(row, col);
    }
    int sumRegion(int row1, int col1, int row2, int col2) {
        int total = 0;
        for (int r = row1; r <= row2; r++) total += pre[r][col2 + 1] - pre[r][col1];
        return total;
    }
};

vector<optional<int>> solve(vector<vector<int>>& matrix, vector<Op>& ops) {
    RowPrefixGrid grid(matrix);
    vector<optional<int>> out;
    for (auto& o : ops) {
        if (o.op == "update") { grid.update(o.a1, o.a2, o.a3); out.push_back(nullopt); }
        else out.push_back(grid.sumRegion(o.a1, o.a2, o.a3, *o.a4));
    }
    return out;
}
