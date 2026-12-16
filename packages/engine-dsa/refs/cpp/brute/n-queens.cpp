static void placeQueens(int n, int row, vector<int>& cols, vector<bool>& taken, vector<vector<string>>& out) {
    if (row == n) {
        for (int a = 0; a < n; a++)
            for (int b = 0; b < n; b++)
                if (a != b && abs(cols[a] - cols[b]) == abs(a - b)) return;
        vector<string> board;
        for (int c : cols) board.push_back(string(c, '.') + "Q" + string(n - c - 1, '.'));
        out.push_back(board);
        return;
    }
    for (int c = 0; c < n; c++) {
        if (taken[c]) continue;
        taken[c] = true;
        cols.push_back(c);
        placeQueens(n, row + 1, cols, taken, out);
        taken[c] = false;
        cols.pop_back();
    }
}

vector<vector<string>> solve(int n) {
    vector<vector<string>> out;
    vector<int> cols;
    vector<bool> taken(n, false);
    placeQueens(n, 0, cols, taken, out);
    return out;
}
