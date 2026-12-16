static int findP(vector<int>& parent, int x) {
    while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }
    return x;
}

int solve(int n, vector<vector<int>>& logs) {
    vector<vector<int>> order = logs;
    stable_sort(order.begin(), order.end(), [](const vector<int>& p, const vector<int>& q) { return p[0] < q[0]; });
    vector<int> parent(n);
    for (int i = 0; i < n; i++) parent[i] = i;
    int groups = n;
    for (auto& l : order) {
        int ra = findP(parent, l[1]), rb = findP(parent, l[2]);
        if (ra != rb) { parent[ra] = rb; groups--; }
        if (groups == 1) return l[0];
    }
    return -1;
}
