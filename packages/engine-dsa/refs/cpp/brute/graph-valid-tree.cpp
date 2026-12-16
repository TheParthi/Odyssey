bool solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        int u = e[0], v = e[1];
        vector<bool> seen(n, false);
        deque<int> queue{u};
        seen[u] = true;
        while (!queue.empty()) {
            int x = queue.front(); queue.pop_front();
            for (int y : adj[x]) if (!seen[y]) { seen[y] = true; queue.push_back(y); }
        }
        if (seen[v]) return false;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    if (n == 0) return true;
    vector<bool> seen(n, false);
    deque<int> queue{0};
    seen[0] = true;
    int count = 1;
    while (!queue.empty()) {
        int x = queue.front(); queue.pop_front();
        for (int y : adj[x]) if (!seen[y]) { seen[y] = true; count++; queue.push_back(y); }
    }
    return count == n;
}
