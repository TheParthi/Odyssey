int solve(int n, vector<vector<int>>& times, int k) {
    vector<vector<pair<int, int>>> adj(n + 1);
    for (auto& t : times) adj[t[0]].push_back({t[1], t[2]});
    const long long INF = LLONG_MAX;
    vector<long long> dist(n + 1, INF);
    dist[k] = 0;
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;
    pq.push({0, k});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (d + w < dist[v]) {
                dist[v] = d + w;
                pq.push({dist[v], v});
            }
        }
    }
    long long most = 0;
    for (int v = 1; v <= n; v++) most = max(most, dist[v]);
    return most == INF ? -1 : (int)most;
}
