static void dfsBridge(int u, int parentEdge, vector<vector<pair<int, int>>>& adj, vector<int>& tin,
                      vector<int>& low, int& timer, vector<vector<int>>& out) {
    tin[u] = low[u] = timer++;
    for (auto [v, i] : adj[u]) {
        if (i == parentEdge) continue;
        if (tin[v] == -1) {
            dfsBridge(v, i, adj, tin, low, timer, out);
            low[u] = min(low[u], low[v]);
            if (low[v] > tin[u]) out.push_back({min(u, v), max(u, v)});
        } else {
            low[u] = min(low[u], tin[v]);
        }
    }
}

vector<vector<int>> solve(int n, vector<vector<int>>& edges) {
    vector<vector<pair<int, int>>> adj(n);
    for (int i = 0; i < (int)edges.size(); i++) {
        adj[edges[i][0]].push_back({edges[i][1], i});
        adj[edges[i][1]].push_back({edges[i][0], i});
    }
    vector<int> tin(n, -1), low(n, 0);
    vector<vector<int>> out;
    int timer = 0;
    for (int s = 0; s < n; s++) if (tin[s] == -1) dfsBridge(s, -1, adj, tin, low, timer, out);
    sort(out.begin(), out.end());
    return out;
}
