vector<int> solve(int n, vector<vector<int>>& edges, vector<vector<int>>& queries) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> par(n, -2), depth(n, 0);
    par[0] = -1;
    deque<int> queue = {0};
    while (!queue.empty()) {
        int x = queue.front();
        queue.pop_front();
        for (int y : adj[x]) if (par[y] == -2) { par[y] = x; depth[y] = depth[x] + 1; queue.push_back(y); }
    }
    auto lca = [&](int a, int b) {
        while (depth[a] > depth[b]) a = par[a];
        while (depth[b] > depth[a]) b = par[b];
        while (a != b) { a = par[a]; b = par[b]; }
        return a;
    };
    vector<int> answer;
    for (auto& q : queries) {
        int c1 = lca(q[0], q[1]), c2 = lca(q[0], q[2]), c3 = lca(q[1], q[2]);
        int best = c1;
        if (depth[c2] > depth[best]) best = c2;
        if (depth[c3] > depth[best]) best = c3;
        answer.push_back(best);
    }
    return answer;
}
