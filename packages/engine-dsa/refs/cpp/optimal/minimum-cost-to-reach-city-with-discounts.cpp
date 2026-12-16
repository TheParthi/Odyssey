int solve(int n, vector<vector<int>>& highways, int discounts) {
    vector<vector<pair<int, int>>> adj(n);
    for (auto& h : highways) {
        adj[h[0]].push_back({h[1], h[2]});
        adj[h[1]].push_back({h[0], h[2]});
    }
    const int INF = INT_MAX;
    vector<vector<int>> dist(n, vector<int>(discounts + 1, INF));
    dist[0][0] = 0;
    priority_queue<array<int, 3>, vector<array<int, 3>>, greater<array<int, 3>>> pq;
    pq.push({0, 0, 0});
    while (!pq.empty()) {
        auto [d, city, used] = pq.top();
        pq.pop();
        if (city == n - 1) return d;
        if (d > dist[city][used]) continue;
        for (auto& [nx, toll] : adj[city]) {
            if (d + toll < dist[nx][used]) {
                dist[nx][used] = d + toll;
                pq.push({d + toll, nx, used});
            }
            if (used < discounts && d + toll / 2 < dist[nx][used + 1]) {
                dist[nx][used + 1] = d + toll / 2;
                pq.push({d + toll / 2, nx, used + 1});
            }
        }
    }
    return -1;
}
