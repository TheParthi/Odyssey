bool solve(string& str, string& pat) {
    int n = pat.size();
    vector<bool> prev(n + 1, false);
    prev[0] = true;
    for (int j = 1; j <= n; j++) prev[j] = prev[j - 1] && pat[j - 1] == '*';
    for (size_t i = 1; i <= str.size(); i++) {
        vector<bool> cur(n + 1, false);
        for (int j = 1; j <= n; j++) {
            char p = pat[j - 1];
            if (p == '*') cur[j] = cur[j - 1] || prev[j];
            else if (p == '?' || p == str[i - 1]) cur[j] = prev[j - 1];
        }
        prev = cur;
    }
    return prev[n];
}
