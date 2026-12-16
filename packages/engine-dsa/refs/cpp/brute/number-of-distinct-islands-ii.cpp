static string islandKey(vector<pair<int,int>>& cells, const int* w) {
    vector<pair<int,int>> pts;
    for (auto& p : cells) pts.push_back({w[0] * p.first + w[1] * p.second, w[2] * p.first + w[3] * p.second});
    sort(pts.begin(), pts.end());
    string s;
    for (auto& p : pts) s += to_string(p.first - pts[0].first) + ":" + to_string(p.second - pts[0].second) + " ";
    return s;
}

int solve(vector<vector<int>>& grid) {
    static const int WAYS[8][4] = {{1, 0, 0, 1}, {1, 0, 0, -1}, {-1, 0, 0, 1}, {-1, 0, 0, -1},
        {0, 1, 1, 0}, {0, 1, -1, 0}, {0, -1, 1, 0}, {0, -1, -1, 0}};
    int rows = grid.size(), cols = grid[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    vector<vector<bool>> seen(rows, vector<bool>(cols, false));
    vector<string> kept;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] == 0 || seen[r][c]) continue;
            seen[r][c] = true;
            vector<pair<int,int>> stack = {{r, c}}, cells;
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
            string own = islandKey(cells, WAYS[0]);
            bool same = false;
            for (auto& base : kept)
                for (int w = 0; w < 8; w++)
                    if (islandKey(cells, WAYS[w]) == base) same = true;
            if (!same) kept.push_back(own);
        }
    return kept.size();
}
