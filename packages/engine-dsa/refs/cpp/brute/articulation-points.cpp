static int piecesWithout(int n, int skip, vector<vector<int>>& adj) {
    vector<bool> seen(n, false);
    int count = 0;
    for (int s = 0; s < n; s++) {
        if (s == skip || seen[s]) continue;
        count++;
        seen[s] = true;
        vector<int> st{s};
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            for (int v : adj[u]) {
                if (v == skip || seen[v]) continue;
                seen[v] = true;
                st.push_back(v);
            }
        }
    }
    return count;
}

vector<int> solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    int base = piecesWithout(n, -1, adj);
    vector<int> points;
    for (int x = 0; x < n; x++) if (piecesWithout(n, x, adj) > base) points.push_back(x);
    if (points.empty()) return {-1};
    return points;
}
