vector<int> solve(int n, vector<Edge>& edges, vector<int>& destroy) {
    const long long INF = LLONG_MAX / 4;
    vector<long long> dist(n, INF);
    dist[0] = 0;
    for (int pass = 1; pass < n; pass++) {
        for (const Edge& e : edges) {
            if (dist[e.u] + e.w < dist[e.v] && dist[e.u] + e.w < destroy[e.v]) dist[e.v] = dist[e.u] + e.w;
            if (dist[e.v] + e.w < dist[e.u] && dist[e.v] + e.w < destroy[e.u]) dist[e.u] = dist[e.v] + e.w;
        }
    }
    vector<int> out(n);
    for (int i = 0; i < n; i++) out[i] = dist[i] < INF ? 1 : 0;
    return out;
}
