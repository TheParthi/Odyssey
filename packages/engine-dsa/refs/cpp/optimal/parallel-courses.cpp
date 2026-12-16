int solve(int n, vector<vector<int>>& relations) {
    vector<int> indeg(n + 1, 0);
    vector<vector<int>> next(n + 1);
    for (auto& r : relations) { next[r[0]].push_back(r[1]); indeg[r[1]]++; }
    vector<int> level;
    for (int c = 1; c <= n; c++) if (indeg[c] == 0) level.push_back(c);
    int sem = 0, taken = 0;
    while (!level.empty()) {
        sem++;
        taken += level.size();
        vector<int> up;
        for (int c : level) for (int b : next[c]) if (--indeg[b] == 0) up.push_back(b);
        level = up;
    }
    return taken == n ? sem : -1;
}
