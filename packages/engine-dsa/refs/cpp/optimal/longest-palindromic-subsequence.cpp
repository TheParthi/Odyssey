int solve(string& s) {
    int n = s.size();
    if (n == 0) return 0;
    vector<int> below(n, 0);
    for (int i = n - 1; i >= 0; i--) {
        vector<int> row(n, 0);
        row[i] = 1;
        for (int j = i + 1; j < n; j++) {
            if (s[i] == s[j]) row[j] = below[j - 1] + 2;
            else row[j] = max(below[j], row[j - 1]);
        }
        below = row;
    }
    return below[n - 1];
}
