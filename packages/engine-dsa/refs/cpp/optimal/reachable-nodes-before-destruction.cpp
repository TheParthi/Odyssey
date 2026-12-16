vector<int> solve(int n, vector<Edge>& edges, vector<int>& destroy) {
    vector<vector<pair<int, long long>>> adj(n);
    for (const Edge& e : edges) {
        adj[e.u].push_back({e.v, e.w});
        adj[e.v].push_back({e.u, e.w});
    }
    const long long INF = LLONG_MAX;
    vector<long long> dist(n, INF);
    dist[0] = 0;
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<pair<long long, int>>> pq;
    pq.push({0, 0});
    while (!pq.empty()) {
        auto [d, x] = pq.top(); pq.pop();
        if (d > dist[x]) continue;
        for (auto& [y, w] : adj[x]) {
            long long t = d + w;
            if (t < dist[y] && t < destroy[y]) {
                dist[y] = t;
                pq.push({t, y});
            }
        }
    }
    vector<int> out(n);
    for (int i = 0; i < n; i++) out[i] = dist[i] < INF ? 1 : 0;
    return out;
}
