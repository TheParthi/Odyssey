int solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<bool> seen(n, false);
    int count = 0;
    for (int s = 0; s < n; s++) {
        if (seen[s]) continue;
        count++;
        seen[s] = true;
        vector<int> st = {s};
        while (!st.empty()) {
            int x = st.back(); st.pop_back();
            for (int y : adj[x]) if (!seen[y]) { seen[y] = true; st.push_back(y); }
        }
    }
    return count;
}
