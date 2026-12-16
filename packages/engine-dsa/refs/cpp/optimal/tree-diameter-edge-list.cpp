static int farthestNode(int start, vector<vector<int>>& adj, vector<int>& dist) {
    fill(dist.begin(), dist.end(), -1);
    dist[start] = 0;
    queue<int> q;
    q.push(start);
    int end = start;
    while (!q.empty()) {
        int x = q.front(); q.pop();
        if (dist[x] > dist[end]) end = x;
        for (int y : adj[x]) if (dist[y] == -1) { dist[y] = dist[x] + 1; q.push(y); }
    }
    return end;
}

int solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> dist(n);
    int p = farthestNode(0, adj, dist);
    int q = farthestNode(p, adj, dist);
    return dist[q];
}
