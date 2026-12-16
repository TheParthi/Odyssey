string solve(vector<string>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    const int moves[4][2] = {{1, 0}, {0, -1}, {0, 1}, {-1, 0}};
    const char letters[4] = {'D', 'L', 'R', 'U'};
    int sr = 0, sc = 0;
    for (int r = 0; r < rows; r++) for (int c = 0; c < cols; c++) if (grid[r][c] == 'A') { sr = r; sc = c; }
    vector<vector<bool>> seen(rows, vector<bool>(cols, false));
    seen[sr][sc] = true;
    vector<tuple<int, int, string>> queue{{sr, sc, ""}};
    for (size_t head = 0; head < queue.size(); head++) {
        auto [r, c, path] = queue[head];
        if (grid[r][c] == 'B') return path;
        for (int d = 0; d < 4; d++) {
            int nr = r + moves[d][0], nc = c + moves[d][1];
            if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
            if (grid[nr][nc] == '#' || seen[nr][nc]) continue;
            seen[nr][nc] = true;
            queue.push_back({nr, nc, path + letters[d]});
        }
    }
    return "";
}
