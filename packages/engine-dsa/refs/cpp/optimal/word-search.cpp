static bool wordMatch(const vector<string>& board, const string& word, vector<vector<bool>>& used, int r, int c, int k) {
    if (k == (int)word.size()) return true;
    if (r < 0 || r >= (int)board.size() || c < 0 || c >= (int)board[0].size()) return false;
    if (used[r][c] || board[r][c] != word[k]) return false;
    used[r][c] = true;
    bool found = wordMatch(board, word, used, r + 1, c, k + 1) || wordMatch(board, word, used, r - 1, c, k + 1) ||
                 wordMatch(board, word, used, r, c + 1, k + 1) || wordMatch(board, word, used, r, c - 1, k + 1);
    used[r][c] = false;
    return found;
}

bool solve(vector<string>& board, string& word) {
    int R = board.size(), C = board[0].size();
    vector<vector<bool>> used(R, vector<bool>(C, false));
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++)
            if (wordMatch(board, word, used, r, c, 0)) return true;
    return false;
}
