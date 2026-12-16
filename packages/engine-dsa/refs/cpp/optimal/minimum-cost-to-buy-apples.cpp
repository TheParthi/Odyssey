vector<int> solve(int n, vector<vector<int>>& roads, vector<int>& appleCost, int k) {
    vector<vector<pair<int, int>>> adj(n);
    for (auto& r : roads) {
        adj[r[0]].push_back({r[1], r[2]});
        adj[r[1]].push_back({r[0], r[2]});
    }
    vector<int> best = appleCost;
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> pq;
    for (int i = 0; i < n; i++) pq.push({best[i], i});
    while (!pq.empty()) {
        auto [d, u] = pq.top();
        pq.pop();
        if (d > best[u]) continue;
        for (auto& [v, c] : adj[u]) {
            int nd = d + (k + 1) * c;
            if (nd < best[v]) {
                best[v] = nd;
                pq.push({nd, v});
            }
        }
    }
    return best;
}
