vector<int> solve(vector<int>& rooms, vector<int>& groups) {
    int n = rooms.size(), size = 1;
    while (size < n) size *= 2;
    vector<int> tree(2 * size, 0), out;
    for (int i = 0; i < n; i++) tree[size + i] = rooms[i];
    for (int v = size - 1; v >= 1; v--) tree[v] = max(tree[2 * v], tree[2 * v + 1]);
    for (int g : groups) {
        if (tree[1] < g) { out.push_back(0); continue; }
        int v = 1;
        while (v < size) v = tree[2 * v] >= g ? 2 * v : 2 * v + 1;
        out.push_back(v - size + 1);
        tree[v] -= g;
        for (v >>= 1; v >= 1; v >>= 1) tree[v] = max(tree[2 * v], tree[2 * v + 1]);
    }
    return out;
}
