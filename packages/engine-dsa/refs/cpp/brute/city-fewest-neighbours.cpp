int solve(int n, vector<vector<int>>& edges, int threshold) {
    const long long INF = LLONG_MAX / 4;
    int best = -1, fewest = INT_MAX;
    for (int s = 0; s < n; s++) {
        vector<long long> dist(n, INF);
        dist[s] = 0;
        for (int round = 1; round < n; round++) {
            for (auto& e : edges) {
                int u = e[0], v = e[1], w = e[2];
                if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
                if (dist[v] + w < dist[u]) dist[u] = dist[v] + w;
            }
        }
        int count = 0;
        for (int j = 0; j < n; j++) if (j != s && dist[j] <= threshold) count++;
        if (count <= fewest) {
            best = s;
            fewest = count;
        }
    }
    return best;
}
