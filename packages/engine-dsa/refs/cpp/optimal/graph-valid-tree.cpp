bool solve(int n, vector<vector<int>>& edges) {
    if ((int)edges.size() != n - 1) return false;
    vector<int> parent(n), size(n, 1);
    for (int i = 0; i < n; i++) parent[i] = i;
    for (auto& e : edges) {
        int ru = e[0]; while (parent[ru] != ru) ru = parent[ru];
        int rv = e[1]; while (parent[rv] != rv) rv = parent[rv];
        if (ru == rv) return false;
        if (size[ru] < size[rv]) swap(ru, rv);
        parent[rv] = ru;
        size[ru] += size[rv];
    }
    return true;
}
