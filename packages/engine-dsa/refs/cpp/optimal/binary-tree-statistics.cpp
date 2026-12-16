vector<int> solve(int n, vector<vector<int>>& edges) {
    if (n == 0) return {-1, 0, 0, 0};
    vector<vector<int>> kids(n);
    for (auto& e : edges) kids[e[0]].push_back(e[1]);
    vector<int> level = {0};
    int height = -1, leaves = 0;
    while (!level.empty()) {
        height++;
        vector<int> next;
        for (int node : level) {
            if (kids[node].empty()) leaves++;
            next.insert(next.end(), kids[node].begin(), kids[node].end());
        }
        level = next;
    }
    return {height, n, leaves, n - leaves};
}
