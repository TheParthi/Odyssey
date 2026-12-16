int solve(int n, vector<vector<int>>& edges) {
    const long long MOD = 1000000007LL;
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> parent(n, -1), order = {0};
    for (size_t i = 0; i < order.size(); i++) {
        int node = order[i];
        for (int next : adj[node]) if (next != parent[node] && next != 0) { parent[next] = node; order.push_back(next); }
    }
    vector<long long> white(n, 1), black(n, 1);
    for (int i = (int)order.size() - 1; i >= 0; i--) {
        int node = order[i], p = parent[node];
        if (p >= 0) {
            white[p] = white[p] * ((white[node] + black[node]) % MOD) % MOD;
            black[p] = black[p] * white[node] % MOD;
        }
    }
    return (int)((white[0] + black[0]) % MOD);
}
