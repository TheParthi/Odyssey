static bool walkAP(int x, vector<vector<int>>& adj, vector<int>& state, int dest) {
    if (state[x] == 1) return false;
    if (state[x] == 2) return true;
    if (adj[x].empty()) return x == dest;
    state[x] = 1;
    for (int y : adj[x]) if (!walkAP(y, adj, state, dest)) return false;
    state[x] = 2;
    return true;
}

bool solve(int n, vector<vector<int>>& edges, int source, int destination) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) adj[e[0]].push_back(e[1]);
    vector<int> state(n, 0);
    return walkAP(source, adj, state, destination);
}
