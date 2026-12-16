int solve(string& s) {
    int n = s.size();
    vector<int> days;
    for (int d = 1; d <= n; d++) if (s[d - 1] == '1') days.push_back(d);
    long long total = (long long) n * (n + 1) / 2;
    long long best = total;
    int cnt = days.size();
    for (int k = 1; k <= cnt; k++) {
        vector<int> chosen(days.begin() + (cnt - k), days.end());
        bool ok = true;
        long long saved = 0;
        for (int j = 0; j < k; j++) {
            if (chosen[j] - (j + 1) < j + 1) ok = false;
            saved += chosen[j];
        }
        if (ok) best = min(best, total - saved);
    }
    return (int) best;
}
