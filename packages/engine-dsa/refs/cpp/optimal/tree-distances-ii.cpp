vector<int> solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> parent(n, -1), depth(n, 0), order = {0};
    for (size_t h = 0; h < order.size(); h++) {
        int x = order[h];
        for (int y : adj[x]) if (y != parent[x]) { parent[y] = x; depth[y] = depth[x] + 1; order.push_back(y); }
    }
    vector<int> size(n, 1);
    for (int k = n - 1; k > 0; k--) size[parent[order[k]]] += size[order[k]];
    vector<long long> ans(n, 0);
    for (int d : depth) ans[0] += d;
    for (int k = 1; k < n; k++) ans[order[k]] = ans[parent[order[k]]] + n - 2LL * size[order[k]];
    return vector<int>(ans.begin(), ans.end());
}
