struct MxState {
    vector<vector<int>> adj;
    vector<int> sum, values;
    vector<array<int, 2>> kids;
    int best = 0;
    int total(int u, int p) {
        sum[u] = values[u];
        for (int v : adj[u]) if (v != p) sum[u] += total(v, u);
        return sum[u];
    }
    void insert(int x) {
        int node = 0;
        for (int b = 9; b >= 0; b--) {
            int bit = (x >> b) & 1;
            if (kids[node][bit] == 0) { kids[node][bit] = kids.size(); kids.push_back({0, 0}); }
            node = kids[node][bit];
        }
    }
    int query(int x) {
        if (kids.size() == 1) return 0;
        int node = 0, res = 0;
        for (int b = 9; b >= 0; b--) {
            int bit = (x >> b) & 1;
            if (kids[node][1 - bit] != 0) { res |= 1 << b; node = kids[node][1 - bit]; }
            else node = kids[node][bit];
        }
        return res;
    }
    void walk(int u, int p) {
        best = max(best, query(sum[u]));
        for (int v : adj[u]) if (v != p) walk(v, u);
        insert(sum[u]);
    }
};

int solve(int n, vector<vector<int>>& edges, vector<int>& values) {
    MxState st;
    st.adj.assign(n, {});
    st.sum.assign(n, 0);
    st.values = values;
    for (auto& e : edges) { st.adj[e[0]].push_back(e[1]); st.adj[e[1]].push_back(e[0]); }
    st.kids.push_back({0, 0});
    st.total(0, -1);
    st.walk(0, -1);
    return st.best;
}
