vector<int> solve(int n, vector<vector<int>>& edges) {
    const long long INF = LLONG_MAX;
    vector<long long> dist(n, INF);
    dist[0] = 0;
    for (int round = 1; round < n; round++) {
        for (auto& e : edges) {
            int u = e[0], v = e[1], w = e[2];
            if (dist[u] != INF && dist[u] + w < dist[v]) dist[v] = dist[u] + w;
        }
    }
    vector<int> out(n);
    for (int i = 0; i < n; i++) out[i] = dist[i] == INF ? -1 : (int)dist[i];
    return out;
}
