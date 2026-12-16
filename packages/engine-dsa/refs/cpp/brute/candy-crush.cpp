vector<vector<int>> solve(vector<vector<int>>& board) {
    int m = board.size(), n = board[0].size();
    while (true) {
        vector<vector<bool>> crush(m, vector<bool>(n, false));
        bool found = false;
        for (int r = 0; r < m; r++)
            for (int c = 0; c < n; c++) {
                int v = board[r][c];
                if (v == 0) continue;
                if (c + 2 < n && board[r][c + 1] == v && board[r][c + 2] == v) {
                    crush[r][c] = crush[r][c + 1] = crush[r][c + 2] = true;
                    found = true;
                }
                if (r + 2 < m && board[r + 1][c] == v && board[r + 2][c] == v) {
                    crush[r][c] = crush[r + 1][c] = crush[r + 2][c] = true;
                    found = true;
                }
            }
        if (!found) break;
        for (int r = 0; r < m; r++)
            for (int c = 0; c < n; c++) if (crush[r][c]) board[r][c] = 0;
        bool moved = true;
        while (moved) {
            moved = false;
            for (int r = m - 1; r > 0; r--)
                for (int c = 0; c < n; c++)
                    if (board[r][c] == 0 && board[r - 1][c] != 0) {
                        board[r][c] = board[r - 1][c];
                        board[r - 1][c] = 0;
                        moved = true;
                    }
        }
    }
    return board;
}
