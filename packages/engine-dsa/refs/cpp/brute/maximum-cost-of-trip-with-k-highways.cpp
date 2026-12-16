int solve(int n, vector<vector<int>>& highways, int k) {
    vector<vector<pair<int, int>>> adj(n);
    for (auto& h : highways) { adj[h[0]].push_back({h[1], h[2]}); adj[h[1]].push_back({h[0], h[2]}); }
    vector<bool> seen(n, false);
    int best = -1;
    function<void(int, int, int)> dfs = [&](int city, int left, int cost) {
        if (left == 0) { best = max(best, cost); return; }
        for (auto& e : adj[city]) {
            if (!seen[e.first]) { seen[e.first] = true; dfs(e.first, left - 1, cost + e.second); seen[e.first] = false; }
        }
    };
    for (int s = 0; s < n; s++) { seen[s] = true; dfs(s, k, 0); seen[s] = false; }
    return best;
}
