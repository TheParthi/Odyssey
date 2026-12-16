vector<int> solve(int n, vector<vector<int>>& flights) {
    const long long MOD = 1000000007LL;
    vector<vector<pair<int, int>>> adj(n + 1);
    for (auto& f : flights) adj[f[0]].push_back({f[1], f[2]});
    vector<long long> dist(n + 1, LLONG_MAX), ways(n + 1, 0);
    vector<int> fewest(n + 1, 0), most(n + 1, 0);
    dist[1] = 0;
    ways[1] = 1;
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> heap;
    heap.push({0, 1});
    while (!heap.empty()) {
        auto [d, u] = heap.top();
        heap.pop();
        if (d > dist[u]) continue;
        for (auto& [v, w] : adj[u]) {
            long long nd = d + w;
            if (nd < dist[v]) {
                dist[v] = nd; ways[v] = ways[u]; fewest[v] = fewest[u] + 1; most[v] = most[u] + 1;
                heap.push({nd, v});
            } else if (nd == dist[v]) {
                ways[v] = (ways[v] + ways[u]) % MOD;
                fewest[v] = min(fewest[v], fewest[u] + 1);
                most[v] = max(most[v], most[u] + 1);
            }
        }
    }
    return {(int)dist[n], (int)ways[n], fewest[n], most[n]};
}
