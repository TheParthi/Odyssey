int lcsRec(const string& a, const string& b, int i, int j) {
    if (i == 0 || j == 0) return 0;
    if (a[i - 1] == b[j - 1]) return 1 + lcsRec(a, b, i - 1, j - 1);
    return max(lcsRec(a, b, i - 1, j), lcsRec(a, b, i, j - 1));
}

int solve(string& a, string& b) {
    return lcsRec(a, b, a.size(), b.size());
}
