int solve(vector<vector<int>>& grid) {
    int R = grid.size(), C = grid[0].size();
    vector<int> dist(R * C, INT_MAX);
    dist[0] = 0;
    deque<int> dq{0};
    int dr[] = {-1, 1, 0, 0}, dc[] = {0, 0, -1, 1};
    while (!dq.empty()) {
        int u = dq.front(); dq.pop_front();
        int r = u / C, c = u % C;
        for (int d = 0; d < 4; d++) {
            int a = r + dr[d], b = c + dc[d];
            if (a < 0 || b < 0 || a >= R || b >= C) continue;
            int w = grid[a][b], v = a * C + b;
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                if (w == 0) dq.push_front(v); else dq.push_back(v);
            }
        }
    }
    return dist[R * C - 1];
}
