int solve(int n, vector<vector<int>>& edges) {
    vector<set<int>> up(n);
    for (auto& e : edges) up[min(e[0], e[1])].insert(max(e[0], e[1]));
    int count = 0;
    for (int u = 0; u < n; u++)
        for (int v : up[u])
            for (int w : up[v])
                if (up[u].count(w)) count++;
    return count;
}
