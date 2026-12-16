static void lightMR(int start, vector<vector<int>>& adj, vector<bool>& lit) {
    lit[start] = true;
    vector<int> stack = {start};
    while (!stack.empty()) {
        int u = stack.back();
        stack.pop_back();
        for (int v : adj[u]) {
            if (!lit[v]) {
                lit[v] = true;
                stack.push_back(v);
            }
        }
    }
}

static void finishMR(int w, vector<vector<int>>& adj, vector<bool>& lit, vector<bool>& done, vector<int>& order) {
    done[w] = true;
    for (int y : adj[w]) if (!lit[y] && !done[y]) finishMR(y, adj, lit, done, order);
    order.push_back(w);
}

int solve(int n, vector<int>& crystals, vector<vector<int>>& runes) {
    vector<vector<int>> adj(n);
    for (auto& r : runes) adj[r[0]].push_back(r[1]);
    vector<bool> lit(n, false), done(n, false);
    vector<int> order;
    for (int x : crystals) if (!lit[x]) lightMR(x, adj, lit);
    for (int x = 0; x < n; x++) if (!lit[x] && !done[x]) finishMR(x, adj, lit, done, order);
    int added = 0;
    for (int k = (int)order.size() - 1; k >= 0; k--) {
        int x = order[k];
        if (!lit[x]) {
            added++;
            lightMR(x, adj, lit);
        }
    }
    return added;
}
