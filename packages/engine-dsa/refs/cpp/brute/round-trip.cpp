vector<int> solve(int n, vector<vector<int>>& edges) {
    for (size_t e = 0; e < edges.size(); e++) {
        int a = edges[e][0], b = edges[e][1];
        vector<vector<int>> adj(n + 1);
        for (size_t k = 0; k < edges.size(); k++) if (k != e) { adj[edges[k][0]].push_back(edges[k][1]); adj[edges[k][1]].push_back(edges[k][0]); }
        vector<int> dist(n + 1, -1), queue{a};
        dist[a] = 0;
        for (size_t q = 0; q < queue.size(); q++)
            for (int w : adj[queue[q]]) if (dist[w] == -1) { dist[w] = dist[queue[q]] + 1; queue.push_back(w); }
        if (dist[b] != -1) {
            vector<int> trip{a, b};
            int cur = b;
            while (cur != a) {
                int nx = INT_MAX;
                for (int w : adj[cur]) if (dist[w] == dist[cur] - 1) nx = min(nx, w);
                cur = nx;
                trip.push_back(cur);
            }
            return trip;
        }
    }
    return {};
}
