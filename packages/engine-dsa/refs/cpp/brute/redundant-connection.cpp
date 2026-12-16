vector<int> solve(vector<vector<int>>& edges) {
    vector<vector<int>> adj(edges.size() + 1);
    for (auto& e : edges) {
        int u = e[0], v = e[1];
        vector<bool> seen(edges.size() + 1, false);
        seen[u] = true;
        vector<int> stack{u};
        while (!stack.empty()) {
            int x = stack.back(); stack.pop_back();
            for (int y : adj[x]) if (!seen[y]) { seen[y] = true; stack.push_back(y); }
        }
        if (seen[v]) return {u, v};
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    return {};
}
