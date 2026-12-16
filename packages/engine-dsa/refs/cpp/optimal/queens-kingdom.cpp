int solve(int k, vector<vector<int>>& edges) {
    int n = edges.size() + 1;
    vector<vector<int>> adj(n + 1);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> parent(n + 1, 0), depth(n + 1, 0), order = {1};
    for (size_t i = 0; i < order.size(); i++) {
        int c = order[i];
        for (int w : adj[c]) if (w != parent[c]) { parent[w] = c; depth[w] = depth[c] + 1; order.push_back(w); }
    }
    vector<int> size(n + 1, 1);
    for (int i = n - 1; i > 0; i--) size[parent[order[i]]] += size[order[i]];
    vector<int> gain;
    for (int c = 1; c <= n; c++) gain.push_back(depth[c] - (size[c] - 1));
    sort(gain.rbegin(), gain.rend());
    int total = 0;
    for (int i = 0; i < k; i++) total += gain[i];
    return total;
}
