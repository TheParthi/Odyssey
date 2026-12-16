vector<int> solve(int n, vector<vector<int>>& flights) {
    vector<vector<int>> adj(n + 1);
    vector<int> indeg(n + 1, 0), order;
    for (auto& f : flights) { adj[f[0]].push_back(f[1]); indeg[f[1]]++; }
    for (int c = 1; c <= n; c++) if (indeg[c] == 0) order.push_back(c);
    for (size_t h = 0; h < order.size(); h++) for (int v : adj[order[h]]) if (--indeg[v] == 0) order.push_back(v);
    vector<int> len(n + 1, 0);
    len[n] = 1;
    for (int k = (int)order.size() - 1; k >= 0; k--) {
        int u = order[k];
        for (int v : adj[u]) if (len[v] > 0 && len[v] + 1 > len[u]) len[u] = len[v] + 1;
    }
    if (len[1] == 0) return {};
    vector<int> route = {1};
    int city = 1;
    while (city != n) {
        int next = n + 1;
        for (int v : adj[city]) if (len[v] == len[city] - 1 && v < next) next = v;
        route.push_back(next);
        city = next;
    }
    return route;
}
