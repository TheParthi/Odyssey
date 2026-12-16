static bool walkBoard(const vector<string>& board, const string& word, vector<vector<bool>>& used, int r, int c, string path) {
    int R = board.size(), C = board[0].size();
    path += board[r][c];
    if (path.size() == word.size()) return path == word;
    used[r][c] = true;
    bool found = false;
    int next[4][2] = {{r + 1, c}, {r - 1, c}, {r, c + 1}, {r, c - 1}};
    for (auto& p : next) {
        int y = p[0], x = p[1];
        if (y < 0 || y >= R || x < 0 || x >= C || used[y][x]) continue;
        if (walkBoard(board, word, used, y, x, path)) found = true;
    }
    used[r][c] = false;
    return found;
}

bool solve(vector<string>& board, string& word) {
    int R = board.size(), C = board[0].size();
    vector<vector<bool>> used(R, vector<bool>(C, false));
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++)
            if (walkBoard(board, word, used, r, c, "")) return true;
    return false;
}
