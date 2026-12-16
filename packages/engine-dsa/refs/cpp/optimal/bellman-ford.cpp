vector<int> solve(int V, vector<vector<int>>& edges, int S) {
    const long long INF = 1000000000LL;
    vector<long long> dist(V, INF);
    dist[S] = 0;
    for (int round = 1; round < V; round++) {
        for (auto& e : edges) {
            if (dist[e[0]] != INF && dist[e[0]] + e[2] < dist[e[1]]) dist[e[1]] = dist[e[0]] + e[2];
        }
    }
    for (auto& e : edges) {
        if (dist[e[0]] != INF && dist[e[0]] + e[2] < dist[e[1]]) return {-1};
    }
    return vector<int>(dist.begin(), dist.end());
}
