static void dfsCut(int u, int parent, vector<vector<int>>& adj, vector<int>& tin, vector<int>& low,
                   vector<bool>& cut, int& timer) {
    tin[u] = low[u] = timer++;
    int children = 0;
    for (int v : adj[u]) {
        if (v == parent) continue;
        if (tin[v] == -1) {
            dfsCut(v, u, adj, tin, low, cut, timer);
            low[u] = min(low[u], low[v]);
            if (low[v] >= tin[u] && parent != -1) cut[u] = true;
            children++;
        } else {
            low[u] = min(low[u], tin[v]);
        }
    }
    if (parent == -1 && children > 1) cut[u] = true;
}

vector<int> solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    vector<int> tin(n, -1), low(n, 0);
    vector<bool> cut(n, false);
    int timer = 0;
    for (int s = 0; s < n; s++) if (tin[s] == -1) dfsCut(s, -1, adj, tin, low, cut, timer);
    vector<int> points;
    for (int u = 0; u < n; u++) if (cut[u]) points.push_back(u);
    if (points.empty()) return {-1};
    return points;
}
