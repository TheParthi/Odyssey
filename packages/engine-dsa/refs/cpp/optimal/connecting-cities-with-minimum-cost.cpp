static int findCC(vector<int>& parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

int solve(int n, vector<vector<int>>& connections) {
    if (n == 1) return 0;
    vector<vector<int>> order = connections;
    stable_sort(order.begin(), order.end(), [](const vector<int>& p, const vector<int>& q) { return p[2] < q[2]; });
    vector<int> parent(n);
    for (int i = 0; i < n; i++) parent[i] = i;
    int total = 0, used = 0;
    for (auto& e : order) {
        int ra = findCC(parent, e[0]), rb = findCC(parent, e[1]);
        if (ra == rb) continue;
        parent[ra] = rb;
        total += e[2];
        if (++used == n - 1) break;
    }
    return used == n - 1 ? total : -1;
}
