static int minIns(const string& s, int i, int j) {
    if (i >= j) return 0;
    if (s[i] == s[j]) return minIns(s, i + 1, j - 1);
    return 1 + min(minIns(s, i + 1, j), minIns(s, i, j - 1));
}

int solve(string& s) {
    return minIns(s, 0, (int)s.size() - 1);
}
