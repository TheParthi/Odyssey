int solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    int count = 0;
    for (int s = 0; s < n; s++) {
        vector<bool> seen(n, false);
        seen[s] = true;
        vector<int> st{s};
        int smallest = s;
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            smallest = min(smallest, u);
            for (int v : adj[u]) {
                if (!seen[v]) {
                    seen[v] = true;
                    st.push_back(v);
                }
            }
        }
        if (smallest == s) count++;
    }
    return count;
}
