vector<int> solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    vector<int> deg(n), queue;
    for (int u = 0; u < n; u++) {
        deg[u] = adj[u].size();
        if (deg[u] == 1) queue.push_back(u);
    }
    for (size_t h = 0; h < queue.size(); h++) {
        int u = queue[h];
        for (int v : adj[u]) if (--deg[v] == 1) queue.push_back(v);
    }
    vector<int> dist(n), wave;
    for (int u = 0; u < n; u++) {
        dist[u] = deg[u] >= 2 ? 0 : -1;
        if (dist[u] == 0) wave.push_back(u);
    }
    for (size_t h = 0; h < wave.size(); h++) {
        int u = wave[h];
        for (int v : adj[u]) {
            if (dist[v] == -1) {
                dist[v] = dist[u] + 1;
                wave.push_back(v);
            }
        }
    }
    return dist;
}
