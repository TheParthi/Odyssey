static int islandSizeAt(vector<vector<int>>& grid, int sr, int sc) {
    int n = grid.size();
    vector<vector<bool>> seen(n, vector<bool>(n, false));
    seen[sr][sc] = true;
    int size = 1;
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    vector<pair<int, int>> st{{sr, sc}};
    while (!st.empty()) {
        auto [r, c] = st.back();
        st.pop_back();
        for (auto& d : dirs) {
            int y = r + d[0], x = c + d[1];
            if (y < 0 || y >= n || x < 0 || x >= n || grid[y][x] != 1 || seen[y][x]) continue;
            seen[y][x] = true;
            size++;
            st.push_back({y, x});
        }
    }
    return size;
}

int solve(vector<vector<int>>& grid) {
    int n = grid.size();
    int best = 0;
    bool flipped = false;
    for (int r = 0; r < n; r++) {
        for (int c = 0; c < n; c++) {
            if (grid[r][c] == 1) continue;
            flipped = true;
            grid[r][c] = 1;
            best = max(best, islandSizeAt(grid, r, c));
            grid[r][c] = 0;
        }
    }
    return flipped ? best : n * n;
}
