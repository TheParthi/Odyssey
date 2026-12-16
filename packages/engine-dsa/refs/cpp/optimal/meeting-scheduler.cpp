vector<int> solve(vector<vector<int>>& slots1, vector<vector<int>>& slots2, int duration) {
    vector<vector<int>> a = slots1, b = slots2;
    auto cmp = [](const vector<int>& x, const vector<int>& y) { return x[0] < y[0]; };
    sort(a.begin(), a.end(), cmp); sort(b.begin(), b.end(), cmp);
    size_t i = 0, j = 0;
    while (i < a.size() && j < b.size()) {
        int lo = max(a[i][0], b[j][0]), hi = min(a[i][1], b[j][1]);
        if (hi - lo >= duration) return {lo, lo + duration};
        if (a[i][1] < b[j][1]) i++; else j++;
    }
    return {};
}
