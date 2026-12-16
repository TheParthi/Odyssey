vector<vector<int>> solve(vector<vector<int>>& matrix) {
    int n = matrix.size();
    vector<array<int, 3>> edges;
    for (int u = 0; u < n; u++)
        for (int v = 0; v < n; v++)
            if (u != v && matrix[u][v] != -1) edges.push_back({u, v, matrix[u][v]});
    const long long INF = LLONG_MAX;
    vector<vector<int>> out(n, vector<int>(n));
    for (int s = 0; s < n; s++) {
        vector<long long> dist(n, INF);
        dist[s] = 0;
        for (int round = 1; round < n; round++) {
            for (auto& e : edges) {
                if (dist[e[0]] != INF && dist[e[0]] + e[2] < dist[e[1]]) dist[e[1]] = dist[e[0]] + e[2];
            }
        }
        for (int j = 0; j < n; j++) out[s][j] = dist[j] == INF ? -1 : (int)dist[j];
    }
    return out;
}
