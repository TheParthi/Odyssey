int solve(int n, vector<vector<int>>& edges, int s, vector<int>& marked) {
    const long long INF = LLONG_MAX / 4;
    vector<long long> dist(n, INF);
    dist[s] = 0;
    for (int pass = 1; pass < n; pass++)
        for (auto& e : edges)
            if (dist[e[0]] < INF && dist[e[0]] + e[2] < dist[e[1]]) dist[e[1]] = dist[e[0]] + e[2];
    long long best = INF;
    for (int v : marked) best = min(best, dist[v]);
    return best >= INF ? -1 : (int)best;
}
