int solve(vector<vector<int>>& forest) {
    int rows = forest.size(), cols = forest[0].size();
    if (forest[0][0] == 0) return -1;
    vector<array<int, 3>> trees;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
            if (forest[r][c] > 1) trees.push_back({forest[r][c], r, c});
    sort(trees.begin(), trees.end());
    int moves[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    int sr = 0, sc = 0, total = 0;
    for (auto& t : trees) {
        int tr = t[1], tc = t[2];
        vector<vector<bool>> seen(rows, vector<bool>(cols, false));
        seen[sr][sc] = true;
        vector<pair<int, int>> queue = {{sr, sc}};
        int steps = 0;
        bool found = sr == tr && sc == tc;
        while (!found && !queue.empty()) {
            vector<pair<int, int>> next;
            for (auto [r, c] : queue) {
                for (auto& m : moves) {
                    int nr = r + m[0], nc = c + m[1];
                    if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || seen[nr][nc] || forest[nr][nc] == 0) continue;
                    seen[nr][nc] = true;
                    next.push_back({nr, nc});
                }
            }
            queue = next;
            steps++;
            found = seen[tr][tc];
        }
        if (!found) return -1;
        total += steps;
        sr = tr;
        sc = tc;
    }
    return total;
}
