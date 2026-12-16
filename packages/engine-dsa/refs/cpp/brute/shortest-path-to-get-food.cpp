int solve(vector<vector<string>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    int best = -1;
    for (int fr = 0; fr < rows; fr++) {
        for (int fc = 0; fc < cols; fc++) {
            if (grid[fr][fc] != "#") continue;
            vector<vector<int>> dist(rows, vector<int>(cols, -1));
            dist[fr][fc] = 0;
            vector<pair<int, int>> queue{{fr, fc}};
            size_t head = 0;
            int r = fr, c = fc;
            while (head < queue.size()) {
                r = queue[head].first; c = queue[head].second;
                head++;
                if (grid[r][c] == "*") break;
                for (auto& d : dirs) {
                    int nr = r + d[0], nc = c + d[1];
                    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
                    if (grid[nr][nc] == "X" || dist[nr][nc] != -1) continue;
                    dist[nr][nc] = dist[r][c] + 1;
                    queue.push_back({nr, nc});
                }
            }
            if (grid[r][c] == "*" && (best == -1 || dist[r][c] < best)) best = dist[r][c];
        }
    }
    return best;
}
