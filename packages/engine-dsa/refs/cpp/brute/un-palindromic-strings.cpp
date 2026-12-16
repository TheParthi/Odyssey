int solve(string& s) {
    int n = s.size();
    if (n > 26) return -1;
    const long long INF = LLONG_MAX / 4;
    long long best = INF;
    for (int c = 0; c < 26; c++) {
        vector<int> xs(n);
        for (int i = 0; i < n; i++) xs[i] = ((s[i] - 'a') - c + 26) % 26;
        sort(xs.begin(), xs.end());
        vector<long long> row(27, 0);
        for (int i = 0; i < n; i++) {
            vector<long long> cand(26);
            for (int t = 0; t < 26; t++) cand[t] = row[t] >= INF ? INF : row[t] + abs(xs[i] - t);
            vector<long long> nr(27, INF);
            for (int t = 0; t < 26; t++) {
                long long mn = INF;
                for (int u = 0; u <= t; u++) mn = min(mn, cand[u]);
                nr[t + 1] = mn;
            }
            row = nr;
        }
        best = min(best, row[26]);
    }
    return (int)best;
}
