vector<int> solve(int n, vector<vector<int>>& edges) {
    vector<vector<pair<int, int>>> adj(n);
    vector<int> indeg(n, 0);
    for (auto& e : edges) {
        adj[e[0]].push_back({e[1], e[2]});
        indeg[e[1]]++;
    }
    queue<int> q;
    for (int x = 0; x < n; x++) if (indeg[x] == 0) q.push(x);
    vector<int> order;
    while (!q.empty()) {
        int u = q.front(); q.pop();
        order.push_back(u);
        for (auto [v, w] : adj[u]) {
            if (--indeg[v] == 0) q.push(v);
        }
    }
    const long long INF = LLONG_MAX;
    vector<long long> dist(n, INF);
    dist[0] = 0;
    for (int u : order) {
        if (dist[u] == INF) continue;
        for (auto [v, w] : adj[u]) {
            if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
        }
    }
    vector<int> out(n);
    for (int i = 0; i < n; i++) out[i] = dist[i] == INF ? -1 : (int)dist[i];
    return out;
}
