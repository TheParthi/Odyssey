int solve(string& haystack, string& needle) {
    int n = haystack.size(), m = needle.size();
    vector<int> lps(m, 0);
    int len = 0;
    for (int i = 1; i < m; i++) {
        while (len > 0 && needle[i] != needle[len]) len = lps[len - 1];
        if (needle[i] == needle[len]) len++;
        lps[i] = len;
    }
    int j = 0;
    for (int i = 0; i < n; i++) {
        while (j > 0 && haystack[i] != needle[j]) j = lps[j - 1];
        if (haystack[i] == needle[j]) j++;
        if (j == m) return i - m + 1;
    }
    return -1;
}
