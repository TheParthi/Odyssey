bool solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) adj[e[0]].push_back(e[1]);
    for (int s = 0; s < n; s++) {
        vector<bool> seen(n, false);
        vector<int> st(adj[s]);
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            if (u == s) return true;
            if (seen[u]) continue;
            seen[u] = true;
            st.insert(st.end(), adj[u].begin(), adj[u].end());
        }
    }
    return false;
}
