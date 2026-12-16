vector<string> solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> matrix(n, vector<int>(n, 0));
    vector<vector<int>> adj(n);
    for (auto& e : edges) { matrix[e[0]][e[1]] = 1; adj[e[0]].push_back(e[1]); }
    vector<string> lines;
    for (int i = 0; i < n; i++) {
        string s;
        for (int j = 0; j < n; j++) { if (j) s += ' '; s += to_string(matrix[i][j]); }
        lines.push_back(s);
    }
    for (int i = 0; i < n; i++) {
        sort(adj[i].begin(), adj[i].end());
        string s = to_string(i) + ":";
        for (int v : adj[i]) s += " " + to_string(v);
        lines.push_back(s);
    }
    return lines;
}
