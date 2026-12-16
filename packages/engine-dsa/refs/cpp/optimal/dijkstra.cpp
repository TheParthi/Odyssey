vector<double> solve(int n, int source, vector<vector<int>>& edges) {
    vector<vector<pair<int, int>>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back({e[1], e[2]});
        adj[e[1]].push_back({e[0], e[2]});
    }
    const double INF = numeric_limits<double>::infinity();
    vector<double> dist(n, INF);
    vector<bool> done(n, false);
    dist[source] = 0;
    for (int round = 0; round < n; round++) {
        int u = -1;
        for (int x = 0; x < n; x++)
            if (!done[x] && dist[x] < INF && (u == -1 || dist[x] < dist[u])) u = x;
        if (u == -1) break;
        done[u] = true;
        for (auto [v, w] : adj[u])
            if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
    }
    return dist;
}
