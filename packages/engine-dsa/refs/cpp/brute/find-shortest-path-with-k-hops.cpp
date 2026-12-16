static void exploreHops(int node, int d, int k, vector<vector<pair<int,int>>>& adj, vector<bool>& onPath, vector<int>& weights, long long& best) {
    if (node == d) {
        vector<int> w = weights;
        sort(w.rbegin(), w.rend());
        long long total = 0;
        for (int i = k; i < (int)w.size(); i++) total += w[i];
        if (best == -1 || total < best) best = total;
        return;
    }
    onPath[node] = true;
    for (auto& e : adj[node]) {
        if (!onPath[e.first]) {
            weights.push_back(e.second);
            exploreHops(e.first, d, k, adj, onPath, weights, best);
            weights.pop_back();
        }
    }
    onPath[node] = false;
}

int solve(int n, vector<vector<int>>& edges, int s, int d, int k) {
    vector<vector<pair<int,int>>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back({e[1], e[2]});
        adj[e[1]].push_back({e[0], e[2]});
    }
    vector<bool> onPath(n, false);
    vector<int> weights;
    long long best = -1;
    exploreHops(s, d, k, adj, onPath, weights, best);
    return (int)best;
}
