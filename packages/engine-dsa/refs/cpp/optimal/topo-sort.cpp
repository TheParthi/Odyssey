vector<int> solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    vector<int> indeg(n, 0);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); indeg[e[1]]++; }
    vector<int> ready;
    for (int u = 0; u < n; u++) if (indeg[u] == 0) ready.push_back(u);
    vector<int> order;
    while (!ready.empty()) {
        auto it = min_element(ready.begin(), ready.end());
        int u = *it;
        ready.erase(it);
        order.push_back(u);
        for (int v : adj[u]) {
            if (--indeg[v] == 0) ready.push_back(v);
        }
    }
    return order;
}
