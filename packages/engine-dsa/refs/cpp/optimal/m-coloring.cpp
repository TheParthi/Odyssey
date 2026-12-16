static bool colorPaint(int v, int n, int m, const vector<vector<int>>& adj, vector<int>& color) {
    if (v == n) return true;
    for (int c = 0; c < m; c++) {
        bool clash = false;
        for (int w : adj[v]) if (color[w] == c) { clash = true; break; }
        if (clash) continue;
        color[v] = c;
        if (colorPaint(v + 1, n, m, adj, color)) return true;
        color[v] = -1;
    }
    return false;
}

bool solve(int n, int m, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> color(n, -1);
    return colorPaint(0, n, m, adj, color);
}
