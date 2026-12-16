int solve(int n, vector<vector<int>>& stargates, vector<vector<int>>& time) {
    vector<int> best(n + 1, -1);
    best[1] = 0;
    for (int round = 1; round < n; round++) {
        for (auto& g : stargates) {
            for (int dir = 0; dir < 2; dir++) {
                int u = dir == 0 ? g[0] : g[1], v = dir == 0 ? g[1] : g[0], w = g[2];
                if (best[u] != -1) {
                    int leave = best[u];
                    while (find(time[u - 1].begin(), time[u - 1].end(), leave) != time[u - 1].end()) leave++;
                    if (best[v] == -1 || leave + w < best[v]) best[v] = leave + w;
                }
            }
        }
    }
    return best[n];
}
