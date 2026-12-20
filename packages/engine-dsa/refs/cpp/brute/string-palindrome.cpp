static bool go(const string& s, int i, int j) {
    if (i >= j) return true;
    if (s[i] != s[j]) return false;
    return go(s, i + 1, j - 1);
}

bool solve(string& s) {
    return go(s, 0, (int)s.size() - 1);
}
