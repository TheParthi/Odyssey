int solve(int n, vector<vector<int>>& highways, int k) {
    if (k >= n) return -1;
    vector<vector<pair<int, int>>> adj(n);
    for (auto& h : highways) { adj[h[0]].push_back({h[1], h[2]}); adj[h[1]].push_back({h[0], h[2]}); }
    vector<vector<int>> dp(1 << n, vector<int>(n, -1));
    for (int v = 0; v < n; v++) dp[1 << v][v] = 0;
    int best = -1;
    for (int mask = 1; mask < (1 << n); mask++) {
        int used = __builtin_popcount(mask) - 1;
        if (used > k) continue;
        for (int v = 0; v < n; v++) {
            if (dp[mask][v] < 0) continue;
            if (used == k) { best = max(best, dp[mask][v]); continue; }
            for (auto& e : adj[v]) {
                int u = e.first;
                if ((mask >> u) & 1) continue;
                int nxt = mask | (1 << u);
                dp[nxt][u] = max(dp[nxt][u], dp[mask][v] + e.second);
            }
        }
    }
    return best;
}
