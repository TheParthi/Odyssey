static bool dfsCycle(int u, vector<vector<int>>& adj, vector<bool>& done, vector<bool>& onPath) {
    done[u] = true;
    onPath[u] = true;
    for (int v : adj[u]) {
        if (onPath[v]) return true;
        if (!done[v] && dfsCycle(v, adj, done, onPath)) return true;
    }
    onPath[u] = false;
    return false;
}

bool solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) adj[e[0]].push_back(e[1]);
    vector<bool> done(n, false), onPath(n, false);
    for (int s = 0; s < n; s++) {
        if (!done[s] && dfsCycle(s, adj, done, onPath)) return true;
    }
    return false;
}
