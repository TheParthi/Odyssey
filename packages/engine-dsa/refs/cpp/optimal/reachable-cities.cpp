vector<int> solve(int n, int start, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) adj[e[0]].push_back(e[1]);
    vector<bool> seen(n, false);
    seen[start] = true;
    queue<int> q;
    q.push(start);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int v : adj[u]) if (!seen[v]) { seen[v] = true; q.push(v); }
    }
    vector<int> res;
    for (int c = 0; c < n; c++) if (seen[c]) res.push_back(c);
    return res;
}
