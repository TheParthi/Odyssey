int solve(vector<vector<string>>& land) {
    int rows = land.size(), cols = land[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    const int NEVER = INT_MAX;
    vector<vector<int>> flood(rows, vector<int>(cols, NEVER)), time(rows, vector<int>(cols, -1));
    deque<pair<int, int>> q;
    int sr = 0, sc = 0;
    for (int i = 0; i < rows; i++) {
        for (int j = 0; j < cols; j++) {
            if (land[i][j] == "*") {
                flood[i][j] = 0;
                q.push_back({i, j});
            }
            if (land[i][j] == "S") {
                sr = i;
                sc = j;
            }
        }
    }
    while (!q.empty()) {
        auto [r, c] = q.front();
        q.pop_front();
        for (auto& d : dirs) {
            int y = r + d[0], x = c + d[1];
            if (y >= 0 && y < rows && x >= 0 && x < cols && flood[y][x] == NEVER && (land[y][x] == "." || land[y][x] == "S")) {
                flood[y][x] = flood[r][c] + 1;
                q.push_back({y, x});
            }
        }
    }
    time[sr][sc] = 0;
    q.push_back({sr, sc});
    while (!q.empty()) {
        auto [r, c] = q.front();
        q.pop_front();
        if (land[r][c] == "D") return time[r][c];
        for (auto& d : dirs) {
            int y = r + d[0], x = c + d[1];
            if (y < 0 || y >= rows || x < 0 || x >= cols || time[y][x] != -1) continue;
            if (land[y][x] == "D" || (land[y][x] == "." && flood[y][x] > time[r][c] + 1)) {
                time[y][x] = time[r][c] + 1;
                q.push_back({y, x});
            }
        }
    }
    return -1;
}
