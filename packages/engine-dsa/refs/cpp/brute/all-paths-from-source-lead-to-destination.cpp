static bool walkAll(int x, int destination, vector<vector<int>>& adj, vector<bool>& onPath) {
    if (adj[x].empty()) return x == destination;
    if (onPath[x]) return false;
    onPath[x] = true;
    for (int y : adj[x]) if (!walkAll(y, destination, adj, onPath)) return false;
    onPath[x] = false;
    return true;
}

bool solve(int n, vector<vector<int>>& edges, int source, int destination) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) adj[e[0]].push_back(e[1]);
    vector<bool> onPath(n, false);
    return walkAll(source, destination, adj, onPath);
}
