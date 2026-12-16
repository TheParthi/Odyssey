int solve(string& s) {
    int n = s.size();
    for (int len = n - 1; len >= 1; len--) {
        for (int i = 0; i + len <= n; i++) {
            for (int j = i + 1; j + len <= n; j++) {
                if (s.substr(i, len) == s.substr(j, len)) {
                    return len;
                }
            }
        }
    }
    return 0;
}
