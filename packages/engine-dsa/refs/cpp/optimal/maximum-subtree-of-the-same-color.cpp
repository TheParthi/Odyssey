int solve(vector<int>& colors, vector<vector<int>>& edges) {
    int n = colors.size();
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> parent(n, -1), order{0};
    for (size_t h = 0; h < order.size(); h++) {
        int x = order[h];
        for (int y : adj[x]) if (y != parent[x]) { parent[y] = x; order.push_back(y); }
    }
    vector<int> size(n, 1);
    vector<bool> same(n, true);
    int best = 0;
    for (int k = n - 1; k >= 0; k--) {
        int x = order[k];
        if (same[x] && size[x] > best) best = size[x];
        int p = parent[x];
        if (p < 0) continue;
        size[p] += size[x];
        if (!same[x] || colors[x] != colors[p]) same[p] = false;
    }
    return best;
}
