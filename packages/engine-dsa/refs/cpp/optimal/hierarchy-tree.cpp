int solve(int n, vector<int>& p) {
    vector<vector<int>> kids(n + 1);
    vector<int> level;
    for (int i = 1; i <= n; i++) {
        if (p[i - 1] == -1) level.push_back(i);
        else kids[p[i - 1]].push_back(i);
    }
    int groups = 0;
    while (!level.empty()) {
        groups++;
        vector<int> next;
        for (int boss : level) next.insert(next.end(), kids[boss].begin(), kids[boss].end());
        level = next;
    }
    return groups;
}
