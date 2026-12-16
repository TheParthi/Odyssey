int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    vector<vector<bool>> seen(rows, vector<bool>(cols, false));
    set<vector<pair<int, int>>> shapes;
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] != 1 || seen[r][c]) continue;
            seen[r][c] = true;
            vector<pair<int, int>> queue = {{r, c}};
            vector<pair<int, int>> cells;
            for (size_t i = 0; i < queue.size(); i++) {
                auto [y, x] = queue[i];
                cells.push_back({y - r, x - c});
                for (auto& d : dirs) {
                    int ny = y + d[0], nx = x + d[1];
                    if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] == 1 && !seen[ny][nx]) {
                        seen[ny][nx] = true;
                        queue.push_back({ny, nx});
                    }
                }
            }
            shapes.insert(cells);
        }
    }
    return shapes.size();
}
