vector<vector<int>> solve(vector<vector<int>>& intervals) {
    vector<vector<int>> sorted = intervals;
    stable_sort(sorted.begin(), sorted.end(), [](const vector<int>& a, const vector<int>& b) { return a[0] < b[0]; });
    vector<vector<int>> out;
    for (auto& iv : sorted) {
        if (!out.empty() && iv[0] <= out.back()[1]) out.back()[1] = max(out.back()[1], iv[1]);
        else out.push_back(iv);
    }
    return out;
}
