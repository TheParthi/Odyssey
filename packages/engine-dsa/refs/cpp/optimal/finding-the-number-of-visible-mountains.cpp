int solve(vector<vector<int>>& peaks) {
    int n = peaks.size();
    vector<pair<long long, long long>> sp(n);
    for (int i = 0; i < n; i++) sp[i] = { (long long)peaks[i][0] - peaks[i][1], (long long)peaks[i][0] + peaks[i][1] };
    sort(sp.begin(), sp.end(), [](auto& a, auto& b) { return a.first != b.first ? a.first < b.first : a.second > b.second; });
    int count = 0;
    long long reach = 0;
    for (int i = 0; i < n; i++) {
        bool same = i > 0 && sp[i - 1] == sp[i];
        bool dup = same || (i + 1 < n && sp[i + 1] == sp[i]);
        if (sp[i].second > reach) { reach = sp[i].second; if (!dup) count++; }
    }
    return count;
}
