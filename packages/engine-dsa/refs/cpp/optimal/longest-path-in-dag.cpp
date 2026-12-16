int solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n + 1);
    vector<int> indeg(n + 1, 0), dist(n + 1, 0), queue;
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); indeg[e[1]]++; }
    for (int s = 1; s <= n; s++) if (indeg[s] == 0) queue.push_back(s);
    int answer = 0;
    for (size_t head = 0; head < queue.size(); head++) {
        int u = queue[head];
        answer = max(answer, dist[u]);
        for (int v : adj[u]) {
            dist[v] = max(dist[v], dist[u] + 1);
            if (--indeg[v] == 0) queue.push_back(v);
        }
    }
    return answer;
}
