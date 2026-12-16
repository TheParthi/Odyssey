bool solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    vector<bool> seen(n, false);
    for (int s = 0; s < n; s++) {
        if (seen[s]) continue;
        seen[s] = true;
        queue<pair<int, int>> q;
        q.push({s, -1});
        while (!q.empty()) {
            auto [u, parent] = q.front(); q.pop();
            for (int v : adj[u]) {
                if (!seen[v]) {
                    seen[v] = true;
                    q.push({v, u});
                } else if (v != parent) {
                    return true;
                }
            }
        }
    }
    return false;
}
