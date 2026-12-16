bool solve(int n, vector<vector<int>>& edges) {
    int m = edges.size();
    for (int i = 0; i < m; i++) {
        int a = edges[i][0], b = edges[i][1];
        vector<bool> seen(n, false);
        seen[a] = true;
        vector<int> st{a};
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            for (int j = 0; j < m; j++) {
                if (j == i) continue;
                int p = edges[j][0], q = edges[j][1];
                int v = p == u ? q : q == u ? p : -1;
                if (v != -1 && !seen[v]) {
                    seen[v] = true;
                    st.push_back(v);
                }
            }
        }
        if (seen[b]) return true;
    }
    return false;
}
