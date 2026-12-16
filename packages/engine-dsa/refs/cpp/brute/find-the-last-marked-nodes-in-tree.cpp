vector<int> solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> answer;
    for (int s = 0; s < n; s++) {
        vector<int> dist(n, -1);
        dist[s] = 0;
        deque<int> queue;
        queue.push_back(s);
        int best = s;
        while (!queue.empty()) {
            int x = queue.front();
            queue.pop_front();
            if (dist[x] > dist[best] || (dist[x] == dist[best] && x < best)) best = x;
            for (int y : adj[x]) if (dist[y] == -1) { dist[y] = dist[x] + 1; queue.push_back(y); }
        }
        answer.push_back(best);
    }
    return answer;
}
