static int findOW(vector<int>& parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

int solve(int n, vector<int>& wells, vector<vector<int>>& pipes) {
    vector<array<int, 3>> edges;
    for (int i = 0; i < (int)wells.size(); i++) edges.push_back({0, i + 1, wells[i]});
    for (auto& p : pipes) edges.push_back({p[0], p[1], p[2]});
    stable_sort(edges.begin(), edges.end(), [](const array<int, 3>& x, const array<int, 3>& y) { return x[2] < y[2]; });
    vector<int> parent(n + 1);
    for (int i = 0; i <= n; i++) parent[i] = i;
    int total = 0, used = 0;
    for (auto& e : edges) {
        int ra = findOW(parent, e[0]), rb = findOW(parent, e[1]);
        if (ra == rb) continue;
        parent[ra] = rb;
        total += e[2];
        if (++used == n) break;
    }
    return total;
}
