vector<int> solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    vector<int> sums;
    for (int src = 0; src < n; src++) {
        vector<int> d(n, -1);
        d[src] = 0;
        int total = 0;
        vector<int> queue = {src};
        for (size_t h = 0; h < queue.size(); h++) {
            int x = queue[h];
            total += d[x];
            for (int y : adj[x]) {
                if (d[y] == -1) {
                    d[y] = d[x] + 1;
                    queue.push_back(y);
                }
            }
        }
        sums.push_back(total);
    }
    return sums;
}
