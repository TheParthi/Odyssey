static int findRoot(vector<int>& parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

int solve(int n, vector<vector<int>>& edges) {
    vector<vector<int>> sorted = edges;
    stable_sort(sorted.begin(), sorted.end(), [](const vector<int>& a, const vector<int>& b) { return a[2] < b[2]; });
    vector<int> parent(n);
    iota(parent.begin(), parent.end(), 0);
    long long weight = 0;
    for (auto& e : sorted) {
        int ru = findRoot(parent, e[0]), rv = findRoot(parent, e[1]);
        if (ru == rv) continue;
        parent[ru] = rv;
        weight += e[2];
    }
    return (int)weight;
}
