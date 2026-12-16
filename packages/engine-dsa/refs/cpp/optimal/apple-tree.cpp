vector<int> solve(vector<vector<int>>& edges, vector<vector<int>>& queries) {
    int n = edges.size() + 1;
    vector<vector<int>> adj(n + 1);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> parent(n + 1, 0), order = {1};
    for (size_t k = 0; k < order.size(); k++) {
        int u = order[k];
        for (int c : adj[u]) if (c != parent[u]) { parent[c] = u; order.push_back(c); }
    }
    vector<long long> cnt(n + 1, 0);
    for (int k = (int)order.size() - 1; k > 0; k--) {
        int v = order[k];
        if (cnt[v] == 0) cnt[v] = 1;
        cnt[parent[v]] += cnt[v];
    }
    vector<int> ans;
    for (auto& q : queries) ans.push_back((int)(cnt[q[0]] * cnt[q[1]]));
    return ans;
}
