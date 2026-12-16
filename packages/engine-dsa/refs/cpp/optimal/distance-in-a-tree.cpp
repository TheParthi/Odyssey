int solve(int n, int k, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> parent(n, -1), order{0};
    for (size_t h = 0; h < order.size(); h++) {
        int x = order[h];
        for (int y : adj[x]) if (y != parent[x]) { parent[y] = x; order.push_back(y); }
    }
    vector<vector<long long>> cnt(n, vector<long long>(k + 1, 0));
    long long pairs = 0;
    for (int h = n - 1; h >= 0; h--) {
        int v = order[h];
        cnt[v][0] = 1;
        for (int c : adj[v]) {
            if (c == parent[v]) continue;
            for (int d = 0; d < k; d++) pairs += cnt[c][d] * cnt[v][k - 1 - d];
            for (int d = 0; d < k; d++) cnt[v][d + 1] += cnt[c][d];
        }
    }
    return (int)pairs;
}
