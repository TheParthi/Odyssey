vector<int> solve(int n, vector<vector<int>>& flights) {
    vector<vector<int>> back(n + 1);
    for (auto& f : flights) back[f[1]].push_back(f[0]);
    for (auto& e : flights) {
        int a = e[0], b = e[1];
        vector<int> dist(n + 1, -1), queue = { a };
        dist[a] = 0;
        for (size_t q = 0; q < queue.size(); q++) {
            int x = queue[q];
            for (int w : back[x]) if (dist[w] == -1) { dist[w] = dist[x] + 1; queue.push_back(w); }
        }
        if (dist[b] != -1) {
            vector<int> trip = { a, b };
            int cur = b;
            while (cur != a) {
                int nxt = INT_MAX;
                for (auto& f : flights) if (f[0] == cur && dist[f[1]] == dist[cur] - 1 && f[1] < nxt) nxt = f[1];
                cur = nxt;
                trip.push_back(cur);
            }
            return trip;
        }
    }
    return {};
}
