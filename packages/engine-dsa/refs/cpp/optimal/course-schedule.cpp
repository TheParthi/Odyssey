bool solve(int n, vector<vector<int>>& prereq) {
    vector<vector<int>> adj(n);
    vector<int> indeg(n, 0);
    for (auto& p : prereq) {
        adj[p[1]].push_back(p[0]);
        indeg[p[0]]++;
    }
    queue<int> q;
    for (int c = 0; c < n; c++) if (indeg[c] == 0) q.push(c);
    int taken = 0;
    while (!q.empty()) {
        int c = q.front(); q.pop();
        taken++;
        for (int next : adj[c]) {
            if (--indeg[next] == 0) q.push(next);
        }
    }
    return taken == n;
}
