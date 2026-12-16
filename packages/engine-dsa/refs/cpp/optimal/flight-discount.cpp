long long solve(int n, vector<vector<int>>& flights) {
    const long long INF = LLONG_MAX / 4;
    vector<vector<pair<int, int>>> go(n + 1), back(n + 1);
    for (auto& f : flights) { go[f[0]].push_back({f[1], f[2]}); back[f[1]].push_back({f[0], f[2]}); }
    vector<vector<long long>> dist;
    for (int round = 0; round < 2; round++) {
        auto& adj = round == 0 ? go : back;
        vector<long long> d(n + 1, INF);
        vector<char> done(n + 1, 0);
        d[round == 0 ? 1 : n] = 0;
        for (int pass = 1; pass <= n; pass++) {
            int x = -1;
            for (int c = 1; c <= n; c++) if (!done[c] && d[c] < INF && (x == -1 || d[c] < d[x])) x = c;
            if (x == -1) break;
            done[x] = 1;
            for (auto& [y, w] : adj[x]) if (d[x] + w < d[y]) d[y] = d[x] + w;
        }
        dist.push_back(d);
    }
    long long best = INF;
    for (auto& f : flights) {
        if (dist[0][f[0]] >= INF || dist[1][f[1]] >= INF) continue;
        long long cost = dist[0][f[0]] + f[2] / 2 + dist[1][f[1]];
        best = min(best, cost);
    }
    return best;
}
