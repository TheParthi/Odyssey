vector<vector<string>> solve(vector<vector<string>>& board) {
    int rows = board.size(), cols = board[0].size();
    vector<vector<string>> b = board;
    vector<vector<bool>> safe(rows, vector<bool>(cols, false));
    vector<pair<int, int>> stack;
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            bool edge = r == 0 || c == 0 || r == rows - 1 || c == cols - 1;
            if (edge && b[r][c] == "O") {
                safe[r][c] = true;
                stack.push_back({r, c});
            }
        }
    }
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    while (!stack.empty()) {
        auto [r, c] = stack.back(); stack.pop_back();
        for (auto& d : dirs) {
            int y = r + d[0], x = c + d[1];
            if (y >= 0 && y < rows && x >= 0 && x < cols && b[y][x] == "O" && !safe[y][x]) {
                safe[y][x] = true;
                stack.push_back({y, x});
            }
        }
    }
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
            if (b[r][c] == "O" && !safe[r][c]) b[r][c] = "X";
    return b;
}
