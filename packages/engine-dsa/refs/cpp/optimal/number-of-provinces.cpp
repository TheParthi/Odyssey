int solve(vector<vector<int>>& adj) {
    int n = adj.size();
    vector<bool> seen(n, false);
    int provinces = 0;
    for (int s = 0; s < n; s++) {
        if (seen[s]) continue;
        provinces++;
        seen[s] = true;
        vector<int> stack = {s};
        while (!stack.empty()) {
            int u = stack.back(); stack.pop_back();
            for (int v = 0; v < n; v++) {
                if (adj[u][v] == 1 && !seen[v]) {
                    seen[v] = true;
                    stack.push_back(v);
                }
            }
        }
    }
    return provinces;
}
