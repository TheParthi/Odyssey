vector<int> solve(int n, vector<vector<int>>& edges, vector<vector<int>>& queries) {
    const long long INF = LLONG_MAX / 4;
    vector<int> out;
    for (auto& q : queries) {
        vector<long long> dist(n + 1, INF);
        dist[q[0]] = 0;
        for (int round = 1; round < n; round++) {
            for (auto& e : edges) {
                int u = e[0], v = e[1], w = e[2];
                if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
                if (dist[v] + w < dist[u]) dist[u] = dist[v] + w;
            }
        }
        out.push_back(dist[q[1]] >= INF ? -1 : (int)dist[q[1]]);
    }
    return out;
}
