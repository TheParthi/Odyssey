static void lfrExplore(int city, int n, const vector<vector<int>>& adj, vector<int>& route, vector<int>& best) {
    if (city == n) {
        if (route.size() > best.size()) best = route;
        return;
    }
    for (int next : adj[city]) {
        route.push_back(next);
        lfrExplore(next, n, adj, route, best);
        route.pop_back();
    }
}

vector<int> solve(int n, vector<vector<int>>& flights) {
    vector<vector<int>> adj(n + 1);
    for (auto& f : flights) adj[f[0]].push_back(f[1]);
    for (auto& l : adj) sort(l.begin(), l.end());
    vector<int> best, route = { 1 };
    lfrExplore(1, n, adj, route, best);
    return best;
}
