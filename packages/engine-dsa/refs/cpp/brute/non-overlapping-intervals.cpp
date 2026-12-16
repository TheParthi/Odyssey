int solve(vector<vector<int>>& intervals) {
    int n = intervals.size(), bestKeep = 0;
    for (int mask = 1; mask < (1 << n); mask++) {
        vector<vector<int>> kept;
        for (int i = 0; i < n; i++) if ((mask >> i) & 1) kept.push_back(intervals[i]);
        stable_sort(kept.begin(), kept.end(), [](const vector<int>& a, const vector<int>& b) { return a[0] < b[0]; });
        bool ok = true;
        for (int k = 1; k < (int)kept.size(); k++) if (kept[k][0] < kept[k - 1][1]) ok = false;
        if (ok) bestKeep = max(bestKeep, (int)kept.size());
    }
    return n - bestKeep;
}
