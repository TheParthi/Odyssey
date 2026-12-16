vector<int> solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<vector<int>> dist;
    int src = 0;
    for (int round = 0; round < 3; round++) {
        vector<int> d(n, -1);
        d[src] = 0;
        vector<int> q = {src};
        for (size_t h = 0; h < q.size(); h++) {
            int x = q[h];
            for (int y : adj[x]) if (d[y] == -1) { d[y] = d[x] + 1; q.push_back(y); }
        }
        src = max_element(d.begin(), d.end()) - d.begin();
        dist.push_back(d);
    }
    vector<int> out(n);
    for (int k = 0; k < n; k++) out[k] = max(dist[1][k], dist[2][k]);
    return out;
}
