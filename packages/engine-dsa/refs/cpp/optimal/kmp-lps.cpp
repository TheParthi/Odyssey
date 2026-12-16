vector<int> solve(string& s) {
    vector<int> lps(s.size(), 0);
    int len = 0;
    for (int i = 1; i < (int)s.size();) {
        if (s[i] == s[len]) lps[i++] = ++len;
        else if (len > 0) len = lps[len - 1];
        else lps[i++] = 0;
    }
    return lps;
}
