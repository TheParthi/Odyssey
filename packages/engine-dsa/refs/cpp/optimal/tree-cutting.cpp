int solve(int n, int k, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> parent(n, -1), order{0};
    for (size_t h = 0; h < order.size(); h++) {
        int x = order[h];
        for (int y : adj[x]) if (y != parent[x]) { parent[y] = x; order.push_back(y); }
    }
    int hi = n / (k + 1), lo = 1;
    while (lo < hi) {
        int mid = (lo + hi + 1) / 2;
        vector<int> sz(n, 1);
        int pieces = 0;
        for (int h = n - 1; h >= 0; h--) {
            int v = order[h];
            if (sz[v] >= mid) pieces++;
            else if (h > 0) sz[parent[v]] += sz[v];
        }
        if (pieces >= k + 1) lo = mid; else hi = mid - 1;
    }
    return lo;
}
