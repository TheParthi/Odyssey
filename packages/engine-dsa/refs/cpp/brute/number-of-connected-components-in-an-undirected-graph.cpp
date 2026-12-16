int solve(int n, vector<vector<int>>& edges) {
    vector<int> label(n);
    for (int i = 0; i < n; i++) label[i] = i;
    bool changed = true;
    while (changed) {
        changed = false;
        for (auto& e : edges) {
            int u = e[0], v = e[1];
            if (label[u] != label[v]) {
                label[u] = min(label[u], label[v]);
                label[v] = label[u];
                changed = true;
            }
        }
    }
    set<int> distinct(label.begin(), label.end());
    return distinct.size();
}
