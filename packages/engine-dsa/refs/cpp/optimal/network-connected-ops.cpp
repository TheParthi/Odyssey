static int findRoot(vector<int>& parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

int solve(int n, vector<vector<int>>& edges) {
    if ((int)edges.size() < n - 1) return -1;
    vector<int> parent(n);
    iota(parent.begin(), parent.end(), 0);
    int parts = n;
    for (auto& e : edges) {
        int ru = findRoot(parent, e[0]), rv = findRoot(parent, e[1]);
        if (ru != rv) {
            parent[ru] = rv;
            parts--;
        }
    }
    return parts - 1;
}
