static void dfsOrder(int u, vector<vector<int>>& adj, vector<bool>& seen, vector<int>& order) {
    seen[u] = true;
    for (int v : adj[u]) if (!seen[v]) dfsOrder(v, adj, seen, order);
    order.push_back(u);
}

static void dfsMark(int u, vector<vector<int>>& radj, vector<bool>& seen) {
    seen[u] = true;
    for (int v : radj[u]) if (!seen[v]) dfsMark(v, radj, seen);
}

int solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n), radj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        radj[e[1]].push_back(e[0]);
    }
    vector<bool> seen(n, false);
    vector<int> order;
    for (int u = 0; u < n; u++) if (!seen[u]) dfsOrder(u, adj, seen, order);
    seen.assign(n, false);
    int count = 0;
    while (!order.empty()) {
        int u = order.back(); order.pop_back();
        if (seen[u]) continue;
        count++;
        dfsMark(u, radj, seen);
    }
    return count;
}
