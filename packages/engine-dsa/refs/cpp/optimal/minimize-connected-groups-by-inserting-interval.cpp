int solve(vector<vector<int>>& intervals, int k) {
    vector<vector<int>> sorted = intervals;
    stable_sort(sorted.begin(), sorted.end(), [](const vector<int>& a, const vector<int>& b) { return a[0] < b[0]; });
    vector<pair<long long, long long>> groups;
    for (auto& s : sorted) {
        if (!groups.empty() && s[0] <= groups.back().second) groups.back().second = max(groups.back().second, (long long)s[1]);
        else groups.push_back({s[0], s[1]});
    }
    int most = 0, j = 0, g = groups.size();
    for (int i = 0; i < g; i++) {
        while (j + 1 < g && groups[j + 1].first <= groups[i].second + k) j++;
        most = max(most, j - i);
    }
    return g - most;
}
