int solve(int n, int k, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    int total = 0;
    for (int src = 0; src < n; src++) {
        vector<int> d(n, -1), queue;
        d[src] = 0;
        queue.push_back(src);
        for (size_t h = 0; h < queue.size(); h++) {
            int x = queue[h];
            if (d[x] == k) total++;
            for (int y : adj[x]) {
                if (d[y] == -1) {
                    d[y] = d[x] + 1;
                    queue.push_back(y);
                }
            }
        }
    }
    return total / 2;
}
