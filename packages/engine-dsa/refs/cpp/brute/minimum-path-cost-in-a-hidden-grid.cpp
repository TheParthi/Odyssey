int solve(vector<vector<int>>& grid, vector<int>& start, vector<int>& target) {
    int R = grid.size(), C = grid[0].size();
    const long long INF = LLONG_MAX;
    vector<vector<long long>> cost(R, vector<long long>(C, INF));
    cost[start[0]][start[1]] = 0;
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    bool changed = true;
    while (changed) {
        changed = false;
        for (int r = 0; r < R; r++)
            for (int c = 0; c < C; c++) {
                if (cost[r][c] == INF) continue;
                for (auto& d : dirs) {
                    int y = r + d[0], x = c + d[1];
                    if (y >= 0 && y < R && x >= 0 && x < C && grid[y][x] > 0 && cost[r][c] + grid[y][x] < cost[y][x]) {
                        cost[y][x] = cost[r][c] + grid[y][x];
                        changed = true;
                    }
                }
            }
    }
    long long t = cost[target[0]][target[1]];
    return t == INF ? -1 : (int)t;
}
