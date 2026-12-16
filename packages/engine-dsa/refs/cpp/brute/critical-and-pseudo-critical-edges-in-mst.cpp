vector<vector<int>> solve(int n, vector<vector<int>>& edges) {
    int m = edges.size();
    vector<int> order(m);
    for (int i = 0; i < m; i++) order[i] = i;
    sort(order.begin(), order.end(), [&](int p, int q) { return edges[p][2] < edges[q][2]; });
    const long long INF = LLONG_MAX;
    auto kruskal = [&](int skip, int force) -> long long {
        vector<int> root(n);
        for (int i = 0; i < n; i++) root[i] = i;
        long long weight = 0;
        int parts = n;
        for (int k = -1; k < m; k++) {
            int i = k < 0 ? force : order[k];
            if (i < 0 || i == skip) continue;
            int a = edges[i][0];
            while (root[a] != a) a = root[a];
            int b = edges[i][1];
            while (root[b] != b) b = root[b];
            if (a == b) continue;
            root[a] = b;
            weight += edges[i][2];
            parts--;
            if (parts == 1) break;
        }
        return parts == 1 ? weight : INF;
    };
    long long base = kruskal(-1, -1);
    vector<int> critical, pseudo;
    for (int e = 0; e < m; e++) {
        if (kruskal(e, -1) > base) {
            critical.push_back(e);
            continue;
        }
        if (kruskal(-1, e) == base) pseudo.push_back(e);
    }
    return {critical, pseudo};
}
