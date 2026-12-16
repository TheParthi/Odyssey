static int midOps(const string& a, const string& b, int i, int j) {
    if (i == 0 || j == 0) return i + j;
    if (a[i - 1] == b[j - 1]) return midOps(a, b, i - 1, j - 1);
    return 1 + min(midOps(a, b, i - 1, j), midOps(a, b, i, j - 1));
}

int solve(string& str1, string& str2) {
    return midOps(str1, str2, str1.size(), str2.size());
}
