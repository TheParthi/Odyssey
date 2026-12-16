int solve(int n, vector<vector<int>>& edges) {
    if (n % 2 == 1) return -1;
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    int cuts = 0;
    for (auto& e : edges) {
        int a = e[0], b = e[1];
        vector<char> seen(n, 0);
        seen[a] = 1;
        vector<int> queue{a};
        for (size_t h = 0; h < queue.size(); h++) {
            int x = queue[h];
            for (int y : adj[x]) {
                if ((x == a && y == b) || seen[y]) continue;
                seen[y] = 1;
                queue.push_back(y);
            }
        }
        if (queue.size() % 2 == 0) cuts++;
    }
    return cuts;
}
