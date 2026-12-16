static void visitDfs(int u, vector<vector<int>>& adj, vector<bool>& done, vector<int>& dfs) {
    done[u] = true;
    dfs.push_back(u);
    for (int v : adj[u]) {
        if (!done[v]) visitDfs(v, adj, done, dfs);
    }
}

Result solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    vector<bool> seen(n, false);
    Result res;
    queue<int> q;
    q.push(0);
    seen[0] = true;
    while (!q.empty()) {
        int u = q.front(); q.pop();
        res.bfs.push_back(u);
        for (int v : adj[u]) {
            if (!seen[v]) {
                seen[v] = true;
                q.push(v);
            }
        }
    }
    vector<bool> done(n, false);
    visitDfs(0, adj, done, res.dfs);
    return res;
}
