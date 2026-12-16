int solve(int n, vector<vector<int>>& edges, int s, int d, int k) {
    vector<vector<pair<int, int>>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back({e[1], e[2]});
        adj[e[1]].push_back({e[0], e[2]});
    }
    vector<vector<int>> dist(n, vector<int>(k + 1, INT_MAX));
    dist[s][0] = 0;
    priority_queue<array<int, 3>, vector<array<int, 3>>, greater<array<int, 3>>> pq;
    pq.push({0, s, 0});
    while (!pq.empty()) {
        auto [cost, node, hops] = pq.top();
        pq.pop();
        if (node == d) return cost;
        if (cost > dist[node][hops]) continue;
        for (auto& [nx, w] : adj[node]) {
            if (cost + w < dist[nx][hops]) {
                dist[nx][hops] = cost + w;
                pq.push({cost + w, nx, hops});
            }
            if (hops < k && cost < dist[nx][hops + 1]) {
                dist[nx][hops + 1] = cost;
                pq.push({cost, nx, hops + 1});
            }
        }
    }
    return -1;
}
