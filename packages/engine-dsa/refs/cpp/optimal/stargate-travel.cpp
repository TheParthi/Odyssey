int solve(int n, vector<vector<int>>& stargates, vector<vector<int>>& time) {
    vector<vector<pair<int, int>>> adj(n + 1);
    for (auto& g : stargates) { adj[g[0]].push_back({g[1], g[2]}); adj[g[1]].push_back({g[0], g[2]}); }
    vector<unordered_set<long long>> blocked(n);
    for (int k = 0; k < (int)time.size() && k < n; k++) for (int x : time[k]) blocked[k].insert(x);
    vector<long long> best(n + 1, -1);
    best[1] = 0;
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<pair<long long, int>>> heap;
    heap.push({0, 1});
    while (!heap.empty()) {
        auto [t, u] = heap.top(); heap.pop();
        if (t > best[u]) continue;
        if (u == n) return (int)t;
        long long leave = t;
        while (blocked[u - 1].count(leave)) leave++;
        for (auto& [v, w] : adj[u])
            if (best[v] == -1 || leave + w < best[v]) { best[v] = leave + w; heap.push({best[v], v}); }
    }
    return -1;
}
