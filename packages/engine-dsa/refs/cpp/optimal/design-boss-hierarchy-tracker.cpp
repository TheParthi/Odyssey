vector<int> solve(int n, vector<Op>& ops) {
    vector<int> parent(n + 1), dist(n + 1, 0), path;
    for (int i = 0; i <= n; i++) parent[i] = i;
    vector<int> out;
    for (auto& o : ops) {
        if (o.op == "join") {
            parent[o.a1] = *o.a2;
            dist[o.a1] = 1;
        } else {
            int x = o.a1;
            path.clear();
            while (parent[x] != x) { path.push_back(x); x = parent[x]; }
            int top = x;
            for (int i = (int)path.size() - 1; i >= 0; i--) {
                int v = path[i], p = parent[v];
                if (p != top) dist[v] += dist[p];
                parent[v] = top;
            }
            out.push_back(dist[o.a1]);
        }
    }
    return out;
}
