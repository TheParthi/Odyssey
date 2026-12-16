vector<vector<int>> solve(vector<vector<int>>& intervals) {
    vector<vector<int>> a = intervals, out;
    stable_sort(a.begin(), a.end(), [](const vector<int>& x, const vector<int>& y) { return x[0] < y[0]; });
    for (auto& iv : a) {
        if (!out.empty() && iv[0] <= out.back()[1]) out.back()[1] = max(out.back()[1], iv[1]);
        else out.push_back({iv[0], iv[1]});
    }
    return out;
}
