int solve(string& s) {
    int n = s.size();
    vector<int> days;
    for (int d = 1; d <= n; d++) if (s[d - 1] == '1') days.push_back(d);
    int m = days.size(), lo = 0, hi = m;
    while (lo < hi) {
        int k = (lo + hi + 1) / 2;
        int start = m - k;
        bool ok = true;
        for (int j = 0; j < k; j++) if (days[start + j] < 2 * (j + 1)) ok = false;
        if (ok) lo = k; else hi = k - 1;
    }
    long long cost = (long long)n * (n + 1) / 2;
    for (int j = m - lo; j < m; j++) cost -= days[j];
    return (int)cost;
}
