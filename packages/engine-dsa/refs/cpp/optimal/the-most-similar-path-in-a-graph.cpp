vector<int> solve(int n, vector<vector<int>>& roads, vector<string>& names, vector<string>& target) {
    int m = target.size();
    vector<vector<int>> adj(n);
    vector<vector<bool>> link(n, vector<bool>(n, false));
    for (auto& r : roads) { adj[r[0]].push_back(r[1]); adj[r[1]].push_back(r[0]); link[r[0]][r[1]] = link[r[1]][r[0]] = true; }
    vector<vector<int>> dp(m, vector<int>(n, 0));
    for (int v = 0; v < n; v++) dp[m - 1][v] = names[v] == target[m - 1] ? 0 : 1;
    for (int i = m - 2; i >= 0; i--)
        for (int v = 0; v < n; v++) {
            int rest = m;
            for (int u : adj[v]) rest = min(rest, dp[i + 1][u]);
            dp[i][v] = (names[v] == target[i] ? 0 : 1) + rest;
        }
    vector<int> path(m, 0);
    int need = m + 1;
    for (int v = 0; v < n; v++) if (dp[0][v] < need) { need = dp[0][v]; path[0] = v; }
    for (int i = 1; i < m; i++) {
        int v = path[i - 1];
        need = dp[i - 1][v] - (names[v] == target[i - 1] ? 0 : 1);
        int u = 0;
        while (u < n && !(link[v][u] && dp[i][u] == need)) u++;
        path[i] = u;
    }
    return path;
}
