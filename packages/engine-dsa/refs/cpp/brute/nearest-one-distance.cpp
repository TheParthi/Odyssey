vector<vector<int>> solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    vector<vector<int>> ans(rows, vector<int>(cols, 0));
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            vector<vector<bool>> seen(rows, vector<bool>(cols, false));
            seen[r][c] = true;
            vector<pair<int, int>> level{{r, c}};
            int d = 0;
            while (true) {
                bool hit = false;
                for (auto& [y, x] : level) if (grid[y][x] == 1) { hit = true; break; }
                if (hit) break;
                vector<pair<int, int>> next;
                for (auto& [y, x] : level) {
                    for (auto& dd : dirs) {
                        int ny = y + dd[0], nx = x + dd[1];
                        if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && !seen[ny][nx]) {
                            seen[ny][nx] = true;
                            next.push_back({ny, nx});
                        }
                    }
                }
                level = next;
                d++;
            }
            ans[r][c] = d;
        }
    }
    return ans;
}
