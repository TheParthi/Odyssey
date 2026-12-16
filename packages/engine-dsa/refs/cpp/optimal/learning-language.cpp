static int findRoot(vector<int>& parent, int x) {
    while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }
    return x;
}

int solve(int n, int m, vector<vector<int>>& languages) {
    vector<int> parent(m + 1);
    for (int i = 0; i <= m; i++) parent[i] = i;
    int silent = 0;
    vector<bool> used(m + 1, false);
    for (auto& known : languages) {
        if (known.empty()) { silent++; continue; }
        for (int lang : known) { used[lang] = true; parent[findRoot(parent, lang)] = findRoot(parent, known[0]); }
    }
    set<int> roots;
    for (int l = 0; l <= m; l++) if (used[l]) roots.insert(findRoot(parent, l));
    if (roots.empty()) return n;
    return silent + (int)roots.size() - 1;
}
