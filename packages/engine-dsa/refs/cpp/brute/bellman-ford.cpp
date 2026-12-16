static void walkBF(int node, long long cost, vector<vector<pair<int, int>>>& adj, vector<long long>& dist, vector<long long>& costAt, vector<bool>& active, bool& negative) {
    dist[node] = min(dist[node], cost);
    costAt[node] = cost;
    active[node] = true;
    for (auto& [next, w] : adj[node]) {
        if (active[next]) {
            if (cost + w - costAt[next] < 0) negative = true;
        } else walkBF(next, cost + w, adj, dist, costAt, active, negative);
    }
    active[node] = false;
}

vector<int> solve(int V, vector<vector<int>>& edges, int S) {
    vector<vector<pair<int, int>>> adj(V);
    for (auto& e : edges) adj[e[0]].push_back({e[1], e[2]});
    vector<long long> dist(V, 1000000000LL), costAt(V, 0);
    vector<bool> active(V, false);
    bool negative = false;
    walkBF(S, 0, adj, dist, costAt, active, negative);
    if (negative) return {-1};
    vector<int> out(V);
    for (int i = 0; i < V; i++) out[i] = (int)dist[i];
    return out;
}
