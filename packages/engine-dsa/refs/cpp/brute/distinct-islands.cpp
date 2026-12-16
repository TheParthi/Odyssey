using Cells = vector<pair<int, int>>;

static bool sameShape(const Cells& a, const Cells& b) {
    if (a.size() != b.size()) return false;
    int dy = b[0].first - a[0].first, dx = b[0].second - a[0].second;
    for (auto& [y, x] : a) {
        bool found = false;
        for (auto& [v, w] : b) if (v == y + dy && w == x + dx) { found = true; break; }
        if (!found) return false;
    }
    return true;
}

int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    vector<vector<bool>> seen(rows, vector<bool>(cols, false));
    vector<Cells> islands;
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] != 1 || seen[r][c]) continue;
            seen[r][c] = true;
            Cells cells{{r, c}};
            for (size_t i = 0; i < cells.size(); i++) {
                auto [y, x] = cells[i];
                for (auto& d : dirs) {
                    int ny = y + d[0], nx = x + d[1];
                    if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] == 1 && !seen[ny][nx]) {
                        seen[ny][nx] = true;
                        cells.push_back({ny, nx});
                    }
                }
            }
            islands.push_back(cells);
        }
    }
    int distinct = 0;
    for (size_t i = 0; i < islands.size(); i++) {
        bool repeat = false;
        for (size_t j = 0; j < i; j++) if (sameShape(islands[i], islands[j])) repeat = true;
        if (!repeat) distinct++;
    }
    return distinct;
}
