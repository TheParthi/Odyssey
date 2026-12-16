int solve(int m, vector<int>& a, vector<vector<int>>& edges) {
    int n = a.size();
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    int count = 0;
    vector<array<int, 3>> st{{0, -1, a[0]}};
    while (!st.empty()) {
        auto [u, from, run] = st.back(); st.pop_back();
        if (run > m) continue;
        if (u != 0 && adj[u].size() == 1) count++;
        for (int v : adj[u]) if (v != from) st.push_back({v, u, a[v] == 1 ? run + 1 : 0});
    }
    return count;
}
