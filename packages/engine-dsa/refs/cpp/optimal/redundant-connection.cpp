vector<int> solve(vector<vector<int>>& edges) {
    vector<int> parent(edges.size() + 1);
    iota(parent.begin(), parent.end(), 0);
    function<int(int)> find = [&](int x) { return parent[x] == x ? x : parent[x] = find(parent[x]); };
    for (auto& e : edges) {
        int a = find(e[0]), b = find(e[1]);
        if (a == b) return {e[0], e[1]};
        parent[a] = b;
    }
    return {};
}
