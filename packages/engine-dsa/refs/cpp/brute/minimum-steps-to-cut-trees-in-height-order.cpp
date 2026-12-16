int solve(vector<vector<int>>& forest) {
    int rows = forest.size(), cols = forest[0].size();
    if (forest[0][0] == 0) return -1;
    vector<array<int, 3>> trees;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
            if (forest[r][c] > 1) trees.push_back({forest[r][c], r, c});
    sort(trees.begin(), trees.end(), [](const array<int, 3>& a, const array<int, 3>& b) { return a[0] < b[0]; });
    int far = rows * cols;
    int sr = 0, sc = 0, total = 0;
    for (auto& tree : trees) {
        int tr = tree[1], tc = tree[2];
        vector<vector<int>> dist(rows, vector<int>(cols, far));
        dist[sr][sc] = 0;
        bool changed = true;
        while (changed) {
            changed = false;
            for (int r = 0; r < rows; r++) {
                for (int c = 0; c < cols; c++) {
                    if (forest[r][c] == 0) continue;
                    int near = min({r > 0 ? dist[r - 1][c] : far, r + 1 < rows ? dist[r + 1][c] : far,
                                    c > 0 ? dist[r][c - 1] : far, c + 1 < cols ? dist[r][c + 1] : far}) + 1;
                    if (near < dist[r][c]) {
                        dist[r][c] = near;
                        changed = true;
                    }
                }
            }
        }
        if (dist[tr][tc] == far) return -1;
        total += dist[tr][tc];
        sr = tr;
        sc = tc;
    }
    return total;
}
