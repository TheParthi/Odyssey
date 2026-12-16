vector<int> solve(int n, vector<vector<int>>& edges) {
    if (n == 0) return {-1, 0, 0, 0};
    int height = 0, leaves = 0;
    for (int v = 0; v < n; v++) {
        int depth = 0, cur = v;
        while (cur != 0) {
            for (auto& e : edges) {
                if (e[1] == cur) { cur = e[0]; break; }
            }
            depth++;
        }
        height = max(height, depth);
        bool hasChild = false;
        for (auto& e : edges) if (e[0] == v) { hasChild = true; break; }
        if (!hasChild) leaves++;
    }
    return {height, n, leaves, n - leaves};
}
