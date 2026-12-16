static void queensPlace(int n, int row, vector<int>& cols, vector<bool>& colUsed, vector<bool>& diag,
                        vector<bool>& anti, vector<vector<string>>& out) {
    if (row == n) {
        vector<string> board;
        for (int c : cols) board.push_back(string(c, '.') + "Q" + string(n - c - 1, '.'));
        out.push_back(board);
        return;
    }
    for (int c = 0; c < n; c++) {
        if (colUsed[c] || diag[row - c + n] || anti[row + c]) continue;
        colUsed[c] = diag[row - c + n] = anti[row + c] = true;
        cols.push_back(c);
        queensPlace(n, row + 1, cols, colUsed, diag, anti, out);
        colUsed[c] = diag[row - c + n] = anti[row + c] = false;
        cols.pop_back();
    }
}

vector<vector<string>> solve(int n) {
    vector<vector<string>> out;
    vector<int> cols;
    vector<bool> colUsed(n, false), diag(2 * n + 1, false), anti(2 * n + 1, false);
    queensPlace(n, 0, cols, colUsed, diag, anti, out);
    return out;
}
