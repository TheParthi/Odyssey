int solve(int n, vector<vector<int>>& edges) {
    if ((int)edges.size() < n - 1) return -1;
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    int parts = 0;
    for (int s = 0; s < n; s++) {
        vector<bool> seen(n, false);
        seen[s] = true;
        queue<int> q;
        q.push(s);
        bool smallest = true;
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            if (u < s) smallest = false;
            for (int v : adj[u]) {
                if (!seen[v]) {
                    seen[v] = true;
                    q.push(v);
                }
            }
        }
        if (smallest) parts++;
    }
    return parts - 1;
}
