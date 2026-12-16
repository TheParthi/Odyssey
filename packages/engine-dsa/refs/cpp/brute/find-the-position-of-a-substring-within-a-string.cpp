int solve(string& text, string& pattern) {
    int n = text.size();
    int m = pattern.size();
    for (int start = 0; start + m <= n; start++) {
        int k = 0;
        while (k < m && text[start + k] == pattern[k]) {
            k++;
        }
        if (k == m) {
            return start;
        }
    }
    return -1;
}
