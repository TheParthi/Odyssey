vector<int> solve(int n, vector<vector<int>>& prereq) {
    vector<vector<int>> adj(n);
    vector<int> indeg(n, 0);
    for (auto& e : prereq) { adj[e[1]].push_back(e[0]); indeg[e[0]]++; }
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
    return (int)order.size() == n ? order : vector<int>{};
}
