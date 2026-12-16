int solve(vector<string>& grid, int r, int c, int maxLeft, int maxRight) {
    int rows = grid.size(), cols = grid[0].size();
    int unreached = rows * cols;
    vector<vector<int>> lefts(rows, vector<int>(cols, unreached));
    lefts[r][c] = 0;
    int moves[4][3] = {{-1, 0, 0}, {1, 0, 0}, {0, 1, 0}, {0, -1, 1}};
    deque<pair<int, int>> dq;
    dq.push_back({r, c});
    while (!dq.empty()) {
        auto [y, x] = dq.front();
        dq.pop_front();
        for (auto& mv : moves) {
            int ny = y + mv[0], nx = x + mv[1], cost = mv[2];
            if (ny < 0 || nx < 0 || ny >= rows || nx >= cols || grid[ny][nx] == '*') continue;
            if (lefts[y][x] + cost < lefts[ny][nx]) {
                lefts[ny][nx] = lefts[y][x] + cost;
                if (cost == 0) dq.push_front({ny, nx}); else dq.push_back({ny, nx});
            }
        }
    }
    int count = 0;
    for (int y = 0; y < rows; y++)
        for (int x = 0; x < cols; x++) {
            int used = lefts[y][x];
            if (used < unreached && used <= maxLeft && (long long)used + x - c <= maxRight) count++;
        }
    return count;
}
