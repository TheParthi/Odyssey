vector<vector<int>> solve(int n, vector<vector<int>>& ranges) {
    vector<bool> covered(n, false);
    for (auto& r : ranges) for (int p = r[0]; p <= r[1]; p++) covered[p] = true;
    vector<vector<int>> out;
    int start = -1;
    for (int p = 0; p < n; p++) {
        if (!covered[p] && start == -1) start = p;
        if (covered[p] && start != -1) { out.push_back({start, p - 1}); start = -1; }
    }
    if (start != -1) out.push_back({start, n - 1});
    return out;
}
