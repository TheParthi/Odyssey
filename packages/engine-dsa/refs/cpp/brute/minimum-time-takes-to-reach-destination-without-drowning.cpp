int solve(vector<vector<string>>& land) {
    int rows = land.size(), cols = land[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    vector<vector<bool>> wet(rows, vector<bool>(cols, false)), seen(rows, vector<bool>(cols, false));
    vector<pair<int,int>> here;
    for (int i = 0; i < rows; i++)
        for (int j = 0; j < cols; j++) {
            wet[i][j] = land[i][j] == "*";
            if (land[i][j] == "S") {
                seen[i][j] = true;
                here.push_back({i, j});
            }
        }
    int time = 0;
    while (!here.empty()) {
        time++;
        vector<vector<bool>> spread = wet;
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++) {
                if (wet[r][c] || !(land[r][c] == "." || land[r][c] == "S")) continue;
                for (auto& d : dirs) {
                    int y = r + d[0], x = c + d[1];
                    if (y >= 0 && y < rows && x >= 0 && x < cols && wet[y][x]) { spread[r][c] = true; break; }
                }
            }
        vector<pair<int,int>> next;
        for (auto& p : here)
            for (auto& d : dirs) {
                int y = p.first + d[0], x = p.second + d[1];
                if (y < 0 || y >= rows || x < 0 || x >= cols || seen[y][x]) continue;
                if (land[y][x] == "D") return time;
                if (land[y][x] == "." && !spread[y][x]) {
                    seen[y][x] = true;
                    next.push_back({y, x});
                }
            }
        wet = spread;
        here = next;
    }
    return -1;
}
