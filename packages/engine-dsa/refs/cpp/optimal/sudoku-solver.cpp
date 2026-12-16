static bool sudokuFits(const vector<string>& b, int r, int c, char d) {
    for (int k = 0; k < 4; k++) {
        if (b[r][k] == d || b[k][c] == d) return false;
        if (b[2 * (r / 2) + k / 2][2 * (c / 2) + k % 2] == d) return false;
    }
    return true;
}

static bool sudokuFill(vector<string>& b, int pos) {
    if (pos == 16) return true;
    int r = pos / 4, c = pos % 4;
    if (b[r][c] != '.') return sudokuFill(b, pos + 1);
    for (char d = '1'; d <= '4'; d++) {
        if (!sudokuFits(b, r, c, d)) continue;
        b[r][c] = d;
        if (sudokuFill(b, pos + 1)) return true;
        b[r][c] = '.';
    }
    return false;
}

vector<string> solve(vector<string>& board) {
    vector<string> b = board;
    if (!sudokuFill(b, 0)) return {};
    return b;
}
