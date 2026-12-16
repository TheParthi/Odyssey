static long long cpsCount(const string& s, int i, int j) {
    if (i > j) return 0;
    if (i == j) return 1;
    if (s[i] == s[j]) return cpsCount(s, i + 1, j) + cpsCount(s, i, j - 1) + 1;
    return cpsCount(s, i + 1, j) + cpsCount(s, i, j - 1) - cpsCount(s, i + 1, j - 1);
}

int solve(string& s) {
    return (int)cpsCount(s, 0, (int)s.size() - 1);
}
