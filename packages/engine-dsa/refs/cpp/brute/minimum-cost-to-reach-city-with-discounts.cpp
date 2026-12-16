static void walkCity(int city, int n, int discounts, vector<vector<pair<int,int>>>& adj, vector<bool>& seen, vector<int>& tolls, long long& best) {
    if (city == n - 1) {
        vector<int> s = tolls;
        sort(s.rbegin(), s.rend());
        long long cost = 0;
        for (int i = 0; i < (int)s.size(); i++) cost += i < discounts ? s[i] / 2 : s[i];
        if (best == -1 || cost < best) best = cost;
        return;
    }
    seen[city] = true;
    for (auto& e : adj[city]) {
        if (!seen[e.first]) {
            tolls.push_back(e.second);
            walkCity(e.first, n, discounts, adj, seen, tolls, best);
            tolls.pop_back();
        }
    }
    seen[city] = false;
}

int solve(int n, vector<vector<int>>& highways, int discounts) {
    vector<vector<pair<int,int>>> adj(n);
    for (auto& h : highways) {
        adj[h[0]].push_back({h[1], h[2]});
        adj[h[1]].push_back({h[0], h[2]});
    }
    vector<bool> seen(n, false);
    vector<int> tolls;
    long long best = -1;
    walkCity(0, n, discounts, adj, seen, tolls, best);
    return (int)best;
}
