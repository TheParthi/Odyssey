static bool fits(const vector<vector<int>>& board, const vector<string>& pattern, int i, int j) {
    int c = pattern[0].size();
    int cells = pattern.size() * c;
    for (int a = 0; a < cells; a++) {
        char p = pattern[a / c][a % c];
        int d = board[i + a / c][j + a % c];
        if (p <= '9' && p - '0' != d) {
            return false;
        }
        for (int b = a + 1; b < cells; b++) {
            char q = pattern[b / c][b % c];
            int e = board[i + b / c][j + b % c];
            if ((p == q) != (d == e)) {
                return false;
            }
        }
    }
    return true;
}

vector<int> solve(vector<vector<int>>& board, vector<string>& pattern) {
    int r = pattern.size();
    int c = pattern[0].size();
    for (int i = 0; i + r <= (int)board.size(); i++) {
        for (int j = 0; j + c <= (int)board[0].size(); j++) {
            if (fits(board, pattern, i, j)) {
                return {i, j};
            }
        }
    }
    return {-1, -1};
}
