static int dsWays(const string& s, const string& t, int i, int j) {
    if (j == 0) return 1;
    if (i < j) return 0;
    if (s[i - 1] == t[j - 1]) return (int)(((long long)dsWays(s, t, i - 1, j - 1) + dsWays(s, t, i - 1, j)) % 1000000007LL);
    return dsWays(s, t, i - 1, j);
}

int solve(string& s, string& t) {
    return dsWays(s, t, s.size(), t.size());
}
