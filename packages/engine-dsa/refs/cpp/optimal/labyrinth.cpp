string solve(vector<string>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    int mv[4][2] = {{1, 0}, {0, -1}, {0, 1}, {-1, 0}};
    const char* let = "DLRU";
    vector<vector<int>> came(rows, vector<int>(cols, -2));
    int sr = -1, sc = -1, gr = -1, gc = -1;
    for (int i = 0; i < rows; i++) for (int j = 0; j < cols; j++) {
        if (grid[i][j] == 'A' && sr < 0) { sr = i; sc = j; }
        if (grid[i][j] == 'B' && gr < 0) { gr = i; gc = j; }
    }
    came[sr][sc] = -1;
    deque<pair<int, int>> q;
    q.push_back({sr, sc});
    while (!q.empty()) {
        auto [r, c] = q.front();
        q.pop_front();
        for (int d = 0; d < 4; d++) {
            int nr = r + mv[d][0], nc = c + mv[d][1];
            if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && grid[nr][nc] != '#' && came[nr][nc] == -2) {
                came[nr][nc] = d;
                q.push_back({nr, nc});
            }
        }
    }
    if (came[gr][gc] == -2) return "";
    string steps;
    int y = gr, x = gc;
    while (came[y][x] != -1) {
        int d = came[y][x];
        steps += let[d];
        y -= mv[d][0];
        x -= mv[d][1];
    }
    reverse(steps.begin(), steps.end());
    return steps;
}
