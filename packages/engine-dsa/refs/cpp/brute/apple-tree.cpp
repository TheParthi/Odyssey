vector<int> solve(vector<vector<int>>& edges, vector<vector<int>>& queries) {
    int n = edges.size() + 1;
    vector<vector<int>> adj(n + 1);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> parent(n + 1, 0), order{1};
    for (size_t k = 0; k < order.size(); k++)
        for (int c : adj[order[k]])
            if (c != parent[order[k]]) { parent[c] = order[k]; order.push_back(c); }
    vector<int> ans;
    for (auto& q : queries) {
        long long lx = 0, ly = 0;
        for (int v = 2; v <= n; v++) {
            if (adj[v].size() == 1) {
                for (int w = v; w != 0; w = parent[w]) {
                    if (w == q[0]) lx++;
                    if (w == q[1]) ly++;
                }
            }
        }
        ans.push_back((int)(lx * ly));
    }
    return ans;
}
