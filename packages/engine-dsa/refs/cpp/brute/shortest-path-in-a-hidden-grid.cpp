int solve(vector<vector<string>>& grid) {
    int rows = grid.size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    vector<vector<int>> dist(rows);
    for (int r = 0; r < rows; r++) {
        dist[r].assign(grid[r].size(), -1);
        for (size_t c = 0; c < grid[r].size(); c++) if (grid[r][c] == "S") dist[r][c] = 0;
    }
    bool changed = true;
    while (changed) {
        changed = false;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < (int)grid[r].size(); c++) {
                if (dist[r][c] == -1) continue;
                for (auto& d : dirs) {
                    int nr = r + d[0], nc = c + d[1];
                    if (nr >= 0 && nr < rows && nc >= 0 && nc < (int)grid[nr].size() && grid[nr][nc] != "#" && (dist[nr][nc] == -1 || dist[nr][nc] > dist[r][c] + 1)) {
                        dist[nr][nc] = dist[r][c] + 1;
                        changed = true;
                    }
                }
            }
        }
    }
    int answer = -1;
    for (int r = 0; r < rows; r++) for (size_t c = 0; c < grid[r].size(); c++) if (grid[r][c] == "T") answer = dist[r][c];
    return answer;
}
