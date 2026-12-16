vector<vector<int>> solve(int n, vector<vector<int>>& edges) {
    int m = edges.size();
    vector<int> order(m);
    for (int i = 0; i < m; i++) order[i] = i;
    stable_sort(order.begin(), order.end(), [&](int p, int q) { return edges[p][2] < edges[q][2]; });
    vector<int> root(n);
    for (int i = 0; i < n; i++) root[i] = i;
    auto find = [&](int x) { while (root[x] != x) x = root[x]; return x; };
    vector<int> critical, pseudo;
    int s = 0;
    while (s < m) {
        int t = s;
        while (t < m && edges[order[t]][2] == edges[order[s]][2]) t++;
        vector<array<int, 3>> group;
        for (int k = s; k < t; k++) {
            int i = order[k];
            int a = find(edges[i][0]), b = find(edges[i][1]);
            if (a != b) group.push_back({i, a, b});
        }
        for (auto& g : group) {
            int i = g[0], a = g[1], b = g[2];
            unordered_set<int> seen{a};
            vector<int> stack{a};
            while (!stack.empty() && !seen.count(b)) {
                int x = stack.back(); stack.pop_back();
                for (auto& h : group) {
                    if (h[0] == i) continue;
                    int y = h[1] == x ? h[2] : h[2] == x ? h[1] : -1;
                    if (y != -1 && seen.insert(y).second) stack.push_back(y);
                }
            }
            (seen.count(b) ? pseudo : critical).push_back(i);
        }
        for (auto& g : group) {
            int ra = find(g[1]), rb = find(g[2]);
            if (ra != rb) root[ra] = rb;
        }
        s = t;
    }
    sort(critical.begin(), critical.end());
    sort(pseudo.begin(), pseudo.end());
    return {critical, pseudo};
}
