vector<int> solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) adj[e[0]].push_back(e[1]);
    vector<vector<bool>> R;
    for (int s = 0; s < n; s++) {
        vector<bool> seen(n, false);
        vector<int> st(adj[s]);
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            if (seen[u]) continue;
            seen[u] = true;
            st.insert(st.end(), adj[u].begin(), adj[u].end());
        }
        R.push_back(seen);
    }
    vector<int> out;
    for (int u = 0; u < n; u++) {
        bool safe = true;
        for (int w = 0; w < n; w++) if (R[u][w] && R[w][w]) safe = false;
        if (safe) out.push_back(u);
    }
    return out;
}
