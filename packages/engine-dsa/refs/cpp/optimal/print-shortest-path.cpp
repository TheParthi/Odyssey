vector<int> solve(int n, vector<vector<int>>& edges) {
    vector<vector<pair<int, int>>> adj(n + 1);
    for (auto& e : edges) {
        adj[e[0]].push_back({e[1], e[2]});
        adj[e[1]].push_back({e[0], e[2]});
    }
    const long long INF = LLONG_MAX;
    vector<long long> dist(n + 1, INF);
    vector<int> parent(n + 1, 0);
    vector<bool> done(n + 1, false);
    dist[1] = 0;
    for (int round = 0; round < n; round++) {
        int u = 0;
        for (int x = 1; x <= n; x++) {
            if (!done[x] && dist[x] < INF && (u == 0 || dist[x] < dist[u])) u = x;
        }
        if (u == 0) break;
        done[u] = true;
        for (auto [v, w] : adj[u]) {
            long long d = dist[u] + w;
            if (d < dist[v] || (d == dist[v] && u < parent[v])) {
                dist[v] = d;
                parent[v] = u;
            }
        }
    }
    if (dist[n] == INF) return {-1};
    vector<int> path = {n};
    while (path.back() != 1) path.push_back(parent[path.back()]);
    vector<int> out = {(int)dist[n]};
    out.insert(out.end(), path.rbegin(), path.rend());
    return out;
}
