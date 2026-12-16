vector<vector<string>> solve(vector<vector<string>>& board) {
    int rows = board.size(), cols = board[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    vector<vector<string>> b(board);
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            if (board[r][c] != "O") continue;
            vector<vector<bool>> seen(rows, vector<bool>(cols, false));
            seen[r][c] = true;
            queue<pair<int, int>> q;
            q.push({r, c});
            bool escapes = false;
            while (!q.empty() && !escapes) {
                auto [y, x] = q.front();
                q.pop();
                if (y == 0 || x == 0 || y == rows - 1 || x == cols - 1) escapes = true;
                for (auto& d : dirs) {
                    int ny = y + d[0], nx = x + d[1];
                    if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && board[ny][nx] == "O" && !seen[ny][nx]) {
                        seen[ny][nx] = true;
                        q.push({ny, nx});
                    }
                }
            }
            if (!escapes) b[r][c] = "X";
        }
    }
    return b;
}
