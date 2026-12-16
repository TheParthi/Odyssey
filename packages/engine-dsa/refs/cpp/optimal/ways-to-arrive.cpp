int solve(int n, vector<vector<int>>& roads) {
    vector<vector<pair<int, int>>> adj(n);
    for (auto& r : roads) {
        adj[r[0]].push_back({r[1], r[2]});
        adj[r[1]].push_back({r[0], r[2]});
    }
    const long long INF = LLONG_MAX;
    vector<long long> dist(n, INF), ways(n, 0);
    vector<bool> done(n, false);
    dist[0] = 0;
    ways[0] = 1;
    for (int round = 0; round < n; round++) {
        int u = -1;
        for (int x = 0; x < n; x++) {
            if (!done[x] && dist[x] < INF && (u == -1 || dist[x] < dist[u])) u = x;
        }
        if (u == -1) break;
        done[u] = true;
        for (auto [v, t] : adj[u]) {
            long long d = dist[u] + t;
            if (d < dist[v]) {
                dist[v] = d;
                ways[v] = ways[u];
            } else if (d == dist[v]) {
                ways[v] = (ways[v] + ways[u]) % 1000000007LL;
            }
        }
    }
    return (int)ways[n - 1];
}
