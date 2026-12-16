int solve(int n, vector<vector<int>>& edges, int k) {
    vector<vector<pair<int, int>>> adj(n);
    set<int> s;
    for (auto& e : edges) { adj[e[0]].push_back({e[1], e[2]}); adj[e[1]].push_back({e[0], e[2]}); s.insert(e[2]); }
    vector<int> costs(s.begin(), s.end());
    auto fits = [&](int money) {
        vector<int> d(n, -1);
        d[0] = 0;
        queue<int> q; q.push(0);
        while (!q.empty()) {
            int x = q.front(); q.pop();
            for (auto [y, w] : adj[x]) if (w <= money && d[y] == -1) { d[y] = d[x] + 1; q.push(y); }
        }
        return d[n - 1] != -1 && d[n - 1] <= k;
    };
    int lo = 0, hi = (int)costs.size() - 1, ans = -1;
    while (lo <= hi) {
        int mid = (lo + hi) / 2;
        if (fits(costs[mid])) { ans = costs[mid]; hi = mid - 1; } else lo = mid + 1;
    }
    return ans;
}
