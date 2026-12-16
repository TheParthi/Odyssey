vector<int> solve(int n, vector<vector<int>>& edges) {
    const int INF = INT_MAX;
    vector<int> dist(n, INF);
    dist[0] = 0;
    for (int round = 1; round < n; round++) {
        for (auto& e : edges) {
            int u = e[0], v = e[1];
            if (dist[u] != INF && dist[u] + 1 < dist[v]) dist[v] = dist[u] + 1;
            if (dist[v] != INF && dist[v] + 1 < dist[u]) dist[u] = dist[v] + 1;
        }
    }
    for (int& d : dist) if (d == INF) d = -1;
    return dist;
}
