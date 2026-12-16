long long solve(int n, vector<vector<int>>& roads) {
    vector<vector<int>> order = roads;
    stable_sort(order.begin(), order.end(), [](const vector<int>& p, const vector<int>& q) { return p[2] < q[2]; });
    vector<int> parent(n + 1);
    for (int c = 0; c <= n; c++) parent[c] = c;
    auto find = [&](int c) {
        while (parent[c] != c) { parent[c] = parent[parent[c]]; c = parent[c]; }
        return c;
    };
    long long total = 0;
    int joined = 0;
    for (auto& r : order) {
        int ra = find(r[0]), rb = find(r[1]);
        if (ra != rb) { parent[ra] = rb; total += r[2]; joined++; }
    }
    if (joined != n - 1) return -1;
    return total;
}
