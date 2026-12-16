struct TarjanRT {
    vector<vector<int>>& adj;
    vector<int> tin, low, comp, stk;
    int timer = 0;
    TarjanRT(vector<vector<int>>& a, int n) : adj(a), tin(n + 1, 0), low(n + 1, 0), comp(n + 1, 0) {}
    void dfs(int u) {
        tin[u] = low[u] = ++timer;
        stk.push_back(u);
        for (int v : adj[u]) {
            if (tin[v] == 0) { dfs(v); low[u] = min(low[u], low[v]); }
            else if (comp[v] == 0) low[u] = min(low[u], tin[v]);
        }
        if (low[u] == tin[u]) {
            int x = 0;
            while (x != u) { x = stk.back(); stk.pop_back(); comp[x] = u; }
        }
    }
};

vector<int> solve(int n, vector<vector<int>>& flights) {
    vector<vector<int>> adj(n + 1), back(n + 1);
    for (auto& f : flights) { adj[f[0]].push_back(f[1]); back[f[1]].push_back(f[0]); }
    TarjanRT t(adj, n);
    for (int s = 1; s <= n; s++) if (t.tin[s] == 0) t.dfs(s);
    int e = -1;
    for (int i = 0; i < (int)flights.size(); i++) if (t.comp[flights[i][0]] == t.comp[flights[i][1]]) { e = i; break; }
    if (e == -1) return {};
    int a = flights[e][0], b = flights[e][1];
    vector<int> dist(n + 1, -1), queue = {a};
    dist[a] = 0;
    for (size_t q = 0; q < queue.size(); q++) {
        int x = queue[q];
        for (int w : back[x]) if (dist[w] == -1) { dist[w] = dist[x] + 1; queue.push_back(w); }
    }
    vector<int> trip = {a, b};
    int cur = b;
    while (cur != a) {
        int nxt = INT_MAX;
        for (int w : adj[cur]) if (dist[w] == dist[cur] - 1 && w < nxt) nxt = w;
        cur = nxt;
        trip.push_back(cur);
    }
    return trip;
}
