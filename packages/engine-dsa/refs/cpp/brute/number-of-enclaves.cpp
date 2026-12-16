int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    int count = 0;
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] != 1) continue;
            vector<vector<bool>> seen(rows, vector<bool>(cols, false));
            seen[r][c] = true;
            queue<pair<int, int>> q;
            q.push({r, c});
            bool escapes = false;
            while (!q.empty() && !escapes) {
                auto [y, x] = q.front();
                q.pop();
                if (y == 0 || x == 0 || y == rows - 1 || x == cols - 1) escapes = true;
                for (auto& d : dirs) {
                    int ny = y + d[0], nx = x + d[1];
                    if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] == 1 && !seen[ny][nx]) {
                        seen[ny][nx] = true;
                        q.push({ny, nx});
                    }
                }
            }
            if (!escapes) count++;
        }
    }
    return count;
}
