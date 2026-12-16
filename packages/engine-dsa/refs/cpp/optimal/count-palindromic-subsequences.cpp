int solve(string& s) {
    int n = s.size();
    if (n == 0) return 0;
    vector<long long> below(n, 0);
    for (int i = n - 1; i >= 0; i--) {
        vector<long long> row(n, 0);
        row[i] = 1;
        for (int j = i + 1; j < n; j++) {
            if (s[i] == s[j]) row[j] = below[j] + row[j - 1] + 1;
            else row[j] = below[j] + row[j - 1] - below[j - 1];
        }
        below = row;
    }
    return (int)below[n - 1];
}
