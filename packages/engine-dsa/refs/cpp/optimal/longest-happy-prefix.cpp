string solve(string& s) {
    if (s.empty()) return "";
    vector<int> lps(s.size(), 0);
    int len = 0;
    for (size_t i = 1; i < s.size();) {
        if (s[i] == s[len]) {
            lps[i++] = ++len;
        } else if (len > 0) {
            len = lps[len - 1];
        } else {
            i++;
        }
    }
    return s.substr(0, lps.back());
}
