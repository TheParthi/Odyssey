vector<int> solve(int n, vector<vector<int>>& edges) {
    const long long INF = LLONG_MAX / 4;
    vector<long long> dist(n + 1, INF);
    dist[1] = 0;
    for (int round = 1; round < n; round++) {
        for (auto& e : edges) {
            int a = e[0], b = e[1], w = e[2];
            if (dist[a] + w < dist[b]) dist[b] = dist[a] + w;
            if (dist[b] + w < dist[a]) dist[a] = dist[b] + w;
        }
    }
    if (dist[n] >= INF) return {-1};
    vector<int> path{n};
    while (path.back() != 1) {
        int v = path.back();
        int best = 0;
        for (auto& e : edges) {
            int a = e[0], b = e[1], w = e[2];
            if (b == v && dist[a] + w == dist[v] && (best == 0 || a < best)) best = a;
            if (a == v && dist[b] + w == dist[v] && (best == 0 || b < best)) best = b;
        }
        path.push_back(best);
    }
    vector<int> out{(int)dist[n]};
    out.insert(out.end(), path.rbegin(), path.rend());
    return out;
}
