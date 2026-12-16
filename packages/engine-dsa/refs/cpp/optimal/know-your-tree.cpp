vector<vector<string>> solve(vector<vector<int>>& children) {
    int n = children.size();
    vector<int> parent(n, -1);
    for (int u = 0; u < n; u++) for (int c : children[u]) if (c != -1) parent[c] = u;
    int root = -1;
    for (int v = 0; v < n; v++) if (parent[v] == -1) { root = v; break; }
    vector<int> depth(n, 0);
    queue<int> q;
    if (root != -1) q.push(root);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int c : children[u]) if (c != -1) { depth[c] = depth[u] + 1; q.push(c); }
    }
    vector<vector<string>> rows;
    for (int v = 0; v < n; v++) {
        string type = "LEAF";
        if (v == root) type = "ROOT";
        else if (children[v][0] != -1 || children[v][1] != -1) type = "INTERNAL";
        rows.push_back({to_string(v), to_string(parent[v]), to_string(depth[v]), type});
    }
    return rows;
}
