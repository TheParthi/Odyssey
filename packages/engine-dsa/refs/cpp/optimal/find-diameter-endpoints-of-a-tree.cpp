string solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    auto bfs = [&](int src) {
        vector<int> d(n, -1);
        d[src] = 0;
        queue<int> q; q.push(src);
        while (!q.empty()) { int x = q.front(); q.pop(); for (int y : adj[x]) if (d[y] == -1) { d[y] = d[x] + 1; q.push(y); } }
        return d;
    };
    auto argmax = [](const vector<int>& d) { return (int)(max_element(d.begin(), d.end()) - d.begin()); };
    int a = argmax(bfs(0));
    auto da = bfs(a);
    int b = argmax(da), D = da[b];
    auto db = bfs(b);
    string out;
    for (int i = 0; i < n; i++) out += max(da[i], db[i]) == D ? '1' : '0';
    return out;
}
