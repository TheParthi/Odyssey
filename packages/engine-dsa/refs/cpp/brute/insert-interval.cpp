vector<vector<int>> solve(vector<vector<int>>& intervals, vector<int>& newInterval) {
    vector<vector<int>> all = intervals;
    all.push_back(newInterval);
    stable_sort(all.begin(), all.end(), [](const vector<int>& a, const vector<int>& b) { return a[0] < b[0]; });
    vector<vector<int>> out;
    for (auto& iv : all) {
        int s = iv[0], e = iv[1];
        if (!out.empty() && s <= out.back()[1]) out.back()[1] = max(out.back()[1], e);
        else out.push_back({s, e});
    }
    return out;
}
