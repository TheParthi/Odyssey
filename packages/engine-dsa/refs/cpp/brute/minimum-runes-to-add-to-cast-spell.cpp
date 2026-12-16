int solve(int n, vector<int>& crystals, vector<vector<int>>& runes) {
    vector<vector<int>> adj(n);
    for (auto& r : runes) adj[r[0]].push_back(r[1]);
    vector<vector<bool>> reach;
    for (int u = 0; u < n; u++) {
        vector<bool> seen(n, false);
        seen[u] = true;
        vector<int> stack = {u};
        while (!stack.empty()) {
            int x = stack.back();
            stack.pop_back();
            for (int v : adj[x]) if (!seen[v]) { seen[v] = true; stack.push_back(v); }
        }
        reach.push_back(seen);
    }
    vector<bool> lit(n, false);
    for (int x : crystals) for (int v = 0; v < n; v++) if (reach[x][v]) lit[v] = true;
    int added = 0;
    for (int u = 0; u < n; u++) {
        if (lit[u]) continue;
        bool first = true;
        for (int v = 0; v < n; v++)
            if (v != u && reach[v][u] && (!reach[u][v] || v < u)) { first = false; break; }
        if (first) added++;
    }
    return added;
}
