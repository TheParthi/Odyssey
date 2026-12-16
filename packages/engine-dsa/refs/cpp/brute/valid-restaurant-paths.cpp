int solve(int m, vector<int>& a, vector<vector<int>>& edges) {
    int n = a.size();
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    vector<int> parent(n, -1);
    vector<int> order = {0};
    for (size_t k = 0; k < order.size(); k++) {
        int u = order[k];
        for (int v : adj[u]) {
            if (v != parent[u]) {
                parent[v] = u;
                order.push_back(v);
            }
        }
    }
    int count = 0;
    for (int leaf = 1; leaf < n; leaf++) {
        if (adj[leaf].size() != 1) continue;
        int run = 0, worst = 0;
        for (int v = leaf; v != -1; v = parent[v]) {
            run = a[v] == 1 ? run + 1 : 0;
            worst = max(worst, run);
        }
        if (worst <= m) count++;
    }
    return count;
}
