int solve(vector<int>& colors, vector<vector<int>>& edges) {
    int n = (int)colors.size();
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    vector<int> parent(n, -1);
    vector<int> order;
    order.push_back(0);
    size_t h = 0;
    while (h < order.size()) {
        int x = order[h];
        h++;
        for (int y : adj[x]) {
            if (y != parent[x]) {
                parent[y] = x;
                order.push_back(y);
            }
        }
    }
    int best = 0;
    for (int v = 0; v < n; v++) {
        vector<int> stack;
        stack.push_back(v);
        int count = 0;
        bool ok = true;
        while (!stack.empty()) {
            int x = stack.back();
            stack.pop_back();
            count++;
            if (colors[x] != colors[v]) ok = false;
            for (int y : adj[x]) {
                if (y != parent[x]) stack.push_back(y);
            }
        }
        if (ok && count > best) best = count;
    }
    return best;
}
