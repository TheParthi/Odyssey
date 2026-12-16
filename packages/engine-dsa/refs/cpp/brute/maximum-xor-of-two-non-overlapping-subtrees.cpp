bool isAbove(const vector<int>& parent, int a, int b) {
    for (int x = b; x != -1; x = parent[x]) if (x == a) return true;
    return false;
}

int solve(int n, vector<vector<int>>& edges, vector<int>& values) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> parent(n, -1), order{0};
    for (size_t k = 0; k < order.size(); k++)
        for (int v : adj[order[k]])
            if (v != 0 && parent[v] == -1) { parent[v] = order[k]; order.push_back(v); }
    vector<long long> sum(n, 0);
    for (int x = 0; x < n; x++) for (int a = x; a != -1; a = parent[a]) sum[a] += values[x];
    long long best = 0;
    for (int u = 0; u < n; u++)
        for (int v = u + 1; v < n; v++)
            if (!isAbove(parent, u, v) && !isAbove(parent, v, u)) best = max(best, sum[u] ^ sum[v]);
    return (int)best;
}
