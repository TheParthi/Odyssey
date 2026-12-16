int solve(string& text, string& pattern) {
    int m = pattern.size();
    vector<int> lps(m, 0);
    int len = 0;
    for (int k = 1; k < m; k++) {
        while (len > 0 && pattern[k] != pattern[len]) len = lps[len - 1];
        if (pattern[k] == pattern[len]) len++;
        lps[k] = len;
    }
    int j = 0;
    for (int i = 0; i < (int)text.size(); i++) {
        while (j > 0 && text[i] != pattern[j]) j = lps[j - 1];
        if (j < m && text[i] == pattern[j]) j++;
        if (j == m) return i - m + 1;
    }
    return -1;
}
