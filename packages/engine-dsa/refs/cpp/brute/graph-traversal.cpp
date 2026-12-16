static vector<int> neighboursOf(const vector<vector<int>>& edges, int u) {
    vector<int> out;
    for (auto& e : edges) {
        if (e[0] == u) out.push_back(e[1]);
        else if (e[1] == u) out.push_back(e[0]);
    }
    return out;
}

static void visitGT(const vector<vector<int>>& edges, int u, vector<bool>& done, vector<int>& dfs) {
    done[u] = true;
    dfs.push_back(u);
    for (int v : neighboursOf(edges, u)) if (!done[v]) visitGT(edges, v, done, dfs);
}

Result solve(int n, vector<vector<int>>& edges) {
    vector<bool> seen(n, false);
    vector<int> bfs;
    queue<int> q;
    q.push(0);
    seen[0] = true;
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        bfs.push_back(u);
        for (int v : neighboursOf(edges, u)) {
            if (!seen[v]) {
                seen[v] = true;
                q.push(v);
            }
        }
    }
    vector<bool> done(n, false);
    vector<int> dfs;
    visitGT(edges, 0, done, dfs);
    Result r;
    r.bfs = bfs;
    r.dfs = dfs;
    return r;
}
