vector<vector<int>> solve(int n, vector<vector<int>>& edges) {
    vector<vector<pair<int, int>>> adj(n);
    for (int i = 0; i < (int)edges.size(); i++) {
        adj[edges[i][0]].push_back({edges[i][1], i});
        adj[edges[i][1]].push_back({edges[i][0], i});
    }
    vector<vector<int>> bridges;
    for (int k = 0; k < (int)edges.size(); k++) {
        int a = edges[k][0], b = edges[k][1];
        vector<bool> seen(n, false);
        seen[a] = true;
        vector<int> st{a};
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            for (auto& [v, i] : adj[u]) {
                if (i == k || seen[v]) continue;
                seen[v] = true;
                st.push_back(v);
            }
        }
        if (!seen[b]) bridges.push_back(a < b ? vector<int>{a, b} : vector<int>{b, a});
    }
    sort(bridges.begin(), bridges.end());
    return bridges;
}
