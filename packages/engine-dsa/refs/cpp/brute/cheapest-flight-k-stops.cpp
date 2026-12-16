static void flyK(int city, long long cost, int used, int dst, int k, vector<vector<pair<int, int>>>& adj, vector<bool>& onPath, long long& best) {
    if (city == dst) {
        best = min(best, cost);
        return;
    }
    if (used == k + 1) return;
    onPath[city] = true;
    for (auto& [next, price] : adj[city]) if (!onPath[next]) flyK(next, cost + price, used + 1, dst, k, adj, onPath, best);
    onPath[city] = false;
}

int solve(int n, vector<vector<int>>& flights, int src, int dst, int k) {
    vector<vector<pair<int, int>>> adj(n);
    for (auto& f : flights) adj[f[0]].push_back({f[1], f[2]});
    vector<bool> onPath(n, false);
    long long best = LLONG_MAX;
    flyK(src, 0, 0, dst, k, adj, onPath, best);
    return best == LLONG_MAX ? -1 : (int)best;
}
