vector<string> solve(vector<string>& board, vector<string>& words) {
    vector<string> grid(board);
    int rows = grid.size(), cols = grid[0].size();
    string word;
    function<bool(int, int, int)> dfs = [&](int y, int x, int k) -> bool {
        if (k == (int)word.size()) return true;
        if (y < 0 || x < 0 || y >= rows || x >= cols || grid[y][x] != word[k]) return false;
        grid[y][x] = '#';
        bool hit = dfs(y + 1, x, k + 1) || dfs(y - 1, x, k + 1) || dfs(y, x + 1, k + 1) || dfs(y, x - 1, k + 1);
        grid[y][x] = board[y][x];
        return hit;
    };
    vector<string> found;
    for (auto& w : words) {
        word = w;
        bool hit = false;
        for (int r = 0; r < rows && !hit; r++)
            for (int c = 0; c < cols && !hit; c++) hit = dfs(r, c, 0);
        if (hit) found.push_back(w);
    }
    sort(found.begin(), found.end());
    return found;
}
