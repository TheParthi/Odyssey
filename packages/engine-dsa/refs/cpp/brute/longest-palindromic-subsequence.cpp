static int lpsBest(const string& s, int i, int j) {
    if (i > j) return 0;
    if (i == j) return 1;
    if (s[i] == s[j]) return 2 + lpsBest(s, i + 1, j - 1);
    return max(lpsBest(s, i + 1, j), lpsBest(s, i, j - 1));
}

int solve(string& s) {
    return lpsBest(s, 0, (int)s.size() - 1);
}
