vector<int> solve(int n, vector<vector<int>>& edges) {
    vector<bool> placed(n, false);
    vector<int> order;
    while ((int)order.size() < n) {
        vector<bool> blocked(n, false);
        for (auto& e : edges) if (!placed[e[0]]) blocked[e[1]] = true;
        int u = 0;
        while (placed[u] || blocked[u]) u++;
        placed[u] = true;
        order.push_back(u);
    }
    return order;
}
