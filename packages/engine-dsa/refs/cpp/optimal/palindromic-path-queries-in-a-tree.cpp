vector<bool> solve(int n, vector<Edge>& edges, string& s, vector<Query>& queries) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e.u].push_back(e.v); adj[e.v].push_back(e.u); }
    int LOG = 1;
    while ((1 << LOG) < n) LOG++;
    vector<vector<int>> up(LOG, vector<int>(n, 0));
    vector<int> depth(n, 0), tin(n, 0), tout(n, 0), fen(n + 1, 0), it(n, 0);
    string letters = s;
    auto add = [&](int i, int d) { for (int k = i + 1; k <= n; k += k & -k) fen[k] ^= d; };
    auto maskOf = [&](int x) { int m = 0; for (int k = tin[x] + 1; k > 0; k -= k & -k) m ^= fen[k]; return m; };
    auto bit = [](char ch) { return 1 << (ch - 'a'); };
    int timer = 0;
    vector<int> st; st.push_back(0); tin[0] = timer++;
    while (!st.empty()) {
        int x = st.back();
        if (it[x] < (int)adj[x].size()) {
            int y = adj[x][it[x]++];
            if (y == up[0][x]) continue;
            depth[y] = depth[x] + 1; up[0][y] = x; tin[y] = timer++; st.push_back(y);
        } else { tout[x] = timer; st.pop_back(); }
    }
    for (int j = 1; j < LOG; j++) for (int x = 0; x < n; x++) up[j][x] = up[j - 1][up[j - 1][x]];
    auto lca = [&](int a, int b) {
        if (depth[a] < depth[b]) swap(a, b);
        for (int j = LOG - 1; j >= 0; j--) if (depth[a] - (1 << j) >= depth[b]) a = up[j][a];
        if (a == b) return a;
        for (int j = LOG - 1; j >= 0; j--) if (up[j][a] != up[j][b]) { a = up[j][a]; b = up[j][b]; }
        return up[0][a];
    };
    for (int x = 0; x < n; x++) { add(tin[x], bit(letters[x])); add(tout[x], bit(letters[x])); }
    vector<bool> ans;
    for (auto& q : queries) {
        if (q.kind == "update") {
            char c = q.c[0];
            int change = bit(letters[q.u]) ^ bit(c);
            letters[q.u] = c;
            add(tin[q.u], change); add(tout[q.u], change);
            continue;
        }
        int top = lca(q.u, q.v);
        int mask = maskOf(q.u) ^ maskOf(q.v) ^ bit(letters[top]);
        ans.push_back((mask & (mask - 1)) == 0);
    }
    return ans;
}
