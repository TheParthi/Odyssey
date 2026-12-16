vector<int> solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> rev(n);
    vector<int> outdeg(n, 0);
    for (auto& e : edges) {
        rev[e[1]].push_back(e[0]);
        outdeg[e[0]]++;
    }
    queue<int> q;
    for (int u = 0; u < n; u++) if (outdeg[u] == 0) q.push(u);
    vector<bool> safe(n, false);
    while (!q.empty()) {
        int v = q.front(); q.pop();
        safe[v] = true;
        for (int u : rev[v]) {
            if (--outdeg[u] == 0) q.push(u);
        }
    }
    vector<int> out;
    for (int u = 0; u < n; u++) if (safe[u]) out.push_back(u);
    return out;
}
