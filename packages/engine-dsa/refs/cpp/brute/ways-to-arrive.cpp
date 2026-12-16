static void walkWays(int node, long long time, int n, vector<vector<pair<int, int>>>& adj, vector<bool>& onPath, long long& best, long long& ways) {
    if (node == n - 1) {
        if (time < best) {
            best = time;
            ways = 0;
        }
        if (time == best) ways++;
        return;
    }
    onPath[node] = true;
    for (auto& [next, t] : adj[node]) if (!onPath[next]) walkWays(next, time + t, n, adj, onPath, best, ways);
    onPath[node] = false;
}

int solve(int n, vector<vector<int>>& roads) {
    vector<vector<pair<int, int>>> adj(n);
    for (auto& r : roads) {
        adj[r[0]].push_back({r[1], r[2]});
        adj[r[1]].push_back({r[0], r[2]});
    }
    vector<bool> onPath(n, false);
    long long best = LLONG_MAX, ways = 0;
    walkWays(0, 0, n, adj, onPath, best, ways);
    return (int)(ways % 1000000007LL);
}
