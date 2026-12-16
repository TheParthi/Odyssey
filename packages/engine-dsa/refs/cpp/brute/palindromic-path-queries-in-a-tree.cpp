vector<bool> solve(int n, vector<Edge>& edges, string& s, vector<Query>& queries) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e.u].push_back(e.v);
        adj[e.v].push_back(e.u);
    }
    vector<int> parent(n, -1), depth(n, 0);
    vector<int> order = {0};
    for (size_t i = 0; i < order.size(); i++) {
        int x = order[i];
        for (int next : adj[x]) {
            if (next == parent[x]) continue;
            parent[next] = x;
            depth[next] = depth[x] + 1;
            order.push_back(next);
        }
    }
    string letters = s;
    vector<bool> answers;
    for (auto& q : queries) {
        if (q.kind == "update") {
            letters[q.u] = q.c[0];
            continue;
        }
        int x = q.u, y = q.v;
        vector<char> path;
        while (x != y) {
            if (depth[x] >= depth[y]) {
                path.push_back(letters[x]);
                x = parent[x];
            } else {
                path.push_back(letters[y]);
                y = parent[y];
            }
        }
        path.push_back(letters[x]);
        set<char> odd;
        for (char ch : path) {
            if (odd.count(ch)) odd.erase(ch);
            else odd.insert(ch);
        }
        answers.push_back(odd.size() <= 1);
    }
    return answers;
}
