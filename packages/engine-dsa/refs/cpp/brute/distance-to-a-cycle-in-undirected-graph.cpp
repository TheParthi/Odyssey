vector<int> solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    vector<bool> onCycle(n, false);
    for (auto& e : edges) {
        int u = e[0], v = e[1];
        vector<bool> seen(n, false);
        seen[u] = true;
        vector<int> stack = {u};
        while (!stack.empty()) {
            int x = stack.back();
            stack.pop_back();
            for (int y : adj[x]) {
                if (!seen[y] && !(x == u && y == v)) {
                    seen[y] = true;
                    stack.push_back(y);
                }
            }
        }
        if (seen[v]) {
            onCycle[u] = true;
            onCycle[v] = true;
        }
    }
    vector<int> dist;
    for (int s = 0; s < n; s++) {
        vector<int> level(n, -1);
        level[s] = 0;
        vector<int> queue = {s};
        size_t head = 0;
        while (!onCycle[queue[head]]) {
            int x = queue[head++];
            for (int y : adj[x]) {
                if (level[y] == -1) {
                    level[y] = level[x] + 1;
                    queue.push_back(y);
                }
            }
        }
        dist.push_back(level[queue[head]]);
    }
    return dist;
}
