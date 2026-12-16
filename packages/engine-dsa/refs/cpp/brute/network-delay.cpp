int solve(int n, vector<vector<int>>& times, int k) {
    const long long INF = LLONG_MAX;
    vector<long long> dist(n + 1, INF);
    dist[k] = 0;
    for (int round = 1; round < n; round++) {
        for (auto& t : times) {
            int u = t[0], v = t[1], w = t[2];
            if (dist[u] != INF && dist[u] + w < dist[v]) dist[v] = dist[u] + w;
        }
    }
    long long most = 0;
    for (int v = 1; v <= n; v++) most = max(most, dist[v]);
    return most == INF ? -1 : (int)most;
}
