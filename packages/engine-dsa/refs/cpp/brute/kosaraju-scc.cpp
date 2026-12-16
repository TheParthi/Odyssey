int solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) adj[e[0]].push_back(e[1]);
    vector<vector<bool>> reach;
    for (int s = 0; s < n; s++) {
        vector<bool> seen(n, false);
        seen[s] = true;
        vector<int> st{s};
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            for (int v : adj[u]) {
                if (seen[v]) continue;
                seen[v] = true;
                st.push_back(v);
            }
        }
        reach.push_back(seen);
    }
    vector<bool> done(n, false);
    int count = 0;
    for (int u = 0; u < n; u++) {
        if (done[u]) continue;
        count++;
        for (int v = 0; v < n; v++) if (reach[u][v] && reach[v][u]) done[v] = true;
    }
    return count;
}
