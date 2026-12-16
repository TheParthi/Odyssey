vector<double> solve(int n, int source, vector<vector<int>>& edges) {
    vector<double> dist(n, numeric_limits<double>::infinity());
    dist[source] = 0;
    for (int round = 1; round < n; round++)
        for (auto& e : edges) {
            int u = e[0], v = e[1], w = e[2];
            if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
            if (dist[v] + w < dist[u]) dist[u] = dist[v] + w;
        }
    return dist;
}
