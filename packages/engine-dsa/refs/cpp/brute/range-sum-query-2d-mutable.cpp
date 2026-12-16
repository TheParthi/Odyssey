struct BruteGrid {
    vector<vector<int>> cells;
    BruteGrid(vector<vector<int>>& matrix) : cells(matrix) {}
    void update(int row, int col, int val) { cells[row][col] = val; }
    int sumRegion(int row1, int col1, int row2, int col2) {
        int total = 0;
        for (int r = row1; r <= row2; r++)
            for (int c = col1; c <= col2; c++) total += cells[r][c];
        return total;
    }
};

vector<optional<int>> solve(vector<vector<int>>& matrix, vector<Op>& ops) {
    BruteGrid grid(matrix);
    vector<optional<int>> out;
    for (auto& o : ops) {
        if (o.op == "update") { grid.update(o.a1, o.a2, o.a3); out.push_back(nullopt); }
        else out.push_back(grid.sumRegion(o.a1, o.a2, o.a3, *o.a4));
    }
    return out;
}
