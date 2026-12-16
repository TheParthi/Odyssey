int solve(vector<vector<int>>& grid, vector<int>& source, vector<int>& destination) {
    int rows = grid.size(), cols = grid[0].size();
    const long long INF = LLONG_MAX / 4;
    vector<vector<long long>> dist(rows, vector<long long>(cols, INF));
    dist[source[0]][source[1]] = 0;
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    bool changed = true;
    while (changed) {
        changed = false;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] == 0) continue;
                long long m = INF;
                for (auto& d : dirs) {
                    int y = r + d[0], x = c + d[1];
                    if (y >= 0 && y < rows && x >= 0 && x < cols) m = min(m, dist[y][x]);
                }
                long long best = m >= INF ? INF : 1 + m;
                if (best < dist[r][c]) {
                    dist[r][c] = best;
                    changed = true;
                }
            }
        }
    }
    long long d = dist[destination[0]][destination[1]];
    return d >= INF ? -1 : (int)d;
}
