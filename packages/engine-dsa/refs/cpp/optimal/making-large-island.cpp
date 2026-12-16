int solve(vector<vector<int>>& grid) {
    int n = grid.size();
    vector<vector<int>> label(n, vector<int>(n, 0));
    vector<int> size = {0};
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    for (int r = 0; r < n; r++) {
        for (int c = 0; c < n; c++) {
            if (grid[r][c] == 0 || label[r][c] > 0) continue;
            int id = size.size();
            label[r][c] = id;
            vector<pair<int, int>> stack = {{r, c}};
            int count = 0;
            while (!stack.empty()) {
                auto [y, x] = stack.back(); stack.pop_back();
                count++;
                for (auto& d : dirs) {
                    int ny = y + d[0], nx = x + d[1];
                    if (ny < 0 || ny >= n || nx < 0 || nx >= n || grid[ny][nx] != 1 || label[ny][nx] > 0) continue;
                    label[ny][nx] = id;
                    stack.push_back({ny, nx});
                }
            }
            size.push_back(count);
        }
    }
    int best = *max_element(size.begin(), size.end());
    for (int r = 0; r < n; r++) {
        for (int c = 0; c < n; c++) {
            if (grid[r][c] == 1) continue;
            set<int> ids;
            for (auto& d : dirs) {
                int y = r + d[0], x = c + d[1];
                if (y >= 0 && y < n && x >= 0 && x < n && label[y][x] > 0) ids.insert(label[y][x]);
            }
            int total = 1;
            for (int id : ids) total += size[id];
            best = max(best, total);
        }
    }
    return best;
}
