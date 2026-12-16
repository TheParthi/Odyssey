int solve(int n, vector<int>& wells, vector<vector<int>>& pipes) {
    int m = pipes.size();
    long long best = LLONG_MAX;
    for (long long mask = 0; mask < (1LL << m); mask++) {
        vector<int> comp(n + 1);
        for (int x = 0; x <= n; x++) comp[x] = x;
        long long cost = 0;
        for (int j = 0; j < m; j++) {
            if ((mask >> j) & 1) {
                cost += pipes[j][2];
                int old = comp[pipes[j][0]], nw = comp[pipes[j][1]];
                for (int x = 0; x <= n; x++) if (comp[x] == old) comp[x] = nw;
            }
        }
        vector<long long> cheap(n + 1, LLONG_MAX);
        for (int h = 1; h <= n; h++) cheap[comp[h]] = min(cheap[comp[h]], (long long)wells[h - 1]);
        for (long long x : cheap) if (x != LLONG_MAX) cost += x;
        if (cost < best) best = cost;
    }
    return (int)best;
}
