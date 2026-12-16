vector<vector<int>> solve(int n, vector<vector<int>>& ranges) {
    vector<vector<int>> sorted = ranges;
    stable_sort(sorted.begin(), sorted.end(), [](auto& a, auto& b) { return a[0] < b[0]; });
    vector<vector<int>> out;
    int last = -1;
    for (auto& r : sorted) {
        if (r[0] > last + 1) out.push_back({last + 1, r[0] - 1});
        last = max(last, r[1]);
    }
    if (last < n - 1) out.push_back({last + 1, n - 1});
    return out;
}
