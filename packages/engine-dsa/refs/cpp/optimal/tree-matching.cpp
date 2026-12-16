int solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> parent(n, -1), order = {0};
    for (size_t h = 0; h < order.size(); h++) {
        int x = order[h];
        for (int y : adj[x]) if (y != parent[x]) { parent[y] = x; order.push_back(y); }
    }
    vector<char> matched(n, 0);
    int count = 0;
    for (int k = n - 1; k > 0; k--) {
        int x = order[k], p = parent[x];
        if (!matched[x] && !matched[p]) { matched[x] = matched[p] = 1; count++; }
    }
    return count;
}
