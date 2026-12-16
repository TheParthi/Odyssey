static bool wcMatch(const string& s, const string& p, int i, int j) {
    if (j == 0) return i == 0;
    if (p[j - 1] == '*') return wcMatch(s, p, i, j - 1) || (i > 0 && wcMatch(s, p, i - 1, j));
    if (i == 0) return false;
    if (p[j - 1] == '?' || p[j - 1] == s[i - 1]) return wcMatch(s, p, i - 1, j - 1);
    return false;
}

bool solve(string& str, string& pat) {
    return wcMatch(str, pat, str.size(), pat.size());
}
