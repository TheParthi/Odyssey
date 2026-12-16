vector<vector<int>> solve(vector<vector<int>>& intervals) {
    vector<vector<int>> a = intervals, out;
    stable_sort(a.begin(), a.end(), [](const vector<int>& x, const vector<int>& y) { return x[0] < y[0]; });
    for (int i = 0; i < (int)a.size(); i++) {
        int start = a[i][0], end = a[i][1];
        if (!out.empty() && end <= out.back()[1]) continue;
        for (int j = i + 1; j < (int)a.size(); j++) { if (a[j][0] <= end) end = max(end, a[j][1]); else break; }
        out.push_back({start, end});
    }
    return out;
}
