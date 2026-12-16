int solve(vector<vector<int>>& grid) {
    static const int WAYS[8][4] = {{1, 0, 0, 1}, {1, 0, 0, -1}, {-1, 0, 0, 1}, {-1, 0, 0, -1},
                                   {0, 1, 1, 0}, {0, 1, -1, 0}, {0, -1, 1, 0}, {0, -1, -1, 0}};
    int rows = grid.size(), cols = grid[0].size();
    vector<vector<bool>> seen(rows, vector<bool>(cols, false));
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    set<vector<pair<int, int>>> shapes;
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] == 0 || seen[r][c]) continue;
            seen[r][c] = true;
            vector<pair<int, int>> stack = {{r, c}}, cells;
            while (!stack.empty()) {
                auto cell = stack.back();
                stack.pop_back();
                cells.push_back(cell);
                for (auto& d : dirs) {
                    int y = cell.first + d[0], x = cell.second + d[1];
                    if (y >= 0 && y < rows && x >= 0 && x < cols && grid[y][x] == 1 && !seen[y][x]) {
                        seen[y][x] = true;
                        stack.push_back({y, x});
                    }
                }
            }
            vector<pair<int, int>> best;
            bool have = false;
            for (auto& w : WAYS) {
                vector<pair<int, int>> pts;
                for (auto& p : cells) pts.push_back({w[0] * p.first + w[1] * p.second, w[2] * p.first + w[3] * p.second});
                sort(pts.begin(), pts.end());
                auto base = pts[0];
                for (auto& p : pts) p = {p.first - base.first, p.second - base.second};
                if (!have || pts < best) {
                    best = pts;
                    have = true;
                }
            }
            shapes.insert(best);
        }
    }
    return shapes.size();
}
