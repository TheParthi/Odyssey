vector<int> solve(int n, vector<vector<int>>& edges, vector<vector<int>>& queries) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> answer;
    for (auto& q : queries) {
        int start = q[0], end = q[1], node = q[2];
        vector<int> par(n, -2);
        par[start] = -1;
        deque<int> queue;
        queue.push_back(start);
        while (!queue.empty()) {
            int x = queue.front();
            queue.pop_front();
            for (int y : adj[x]) if (par[y] == -2) { par[y] = x; queue.push_back(y); }
        }
        vector<int> path = {end};
        while (path.back() != start) path.push_back(par[path.back()]);
        vector<int> dist(n, -1);
        dist[node] = 0;
        queue.push_back(node);
        while (!queue.empty()) {
            int x = queue.front();
            queue.pop_front();
            for (int y : adj[x]) if (dist[y] == -1) { dist[y] = dist[x] + 1; queue.push_back(y); }
        }
        int best = path[0];
        for (int p : path) if (dist[p] < dist[best]) best = p;
        answer.push_back(best);
    }
    return answer;
}
