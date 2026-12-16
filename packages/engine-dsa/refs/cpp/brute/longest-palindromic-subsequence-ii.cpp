static int longestLPB(const string& s, int i, int j, char last) {
    if (i >= j) return 0;
    if (s[i] == s[j] && s[i] != last) return 2 + longestLPB(s, i + 1, j - 1, s[i]);
    return max(longestLPB(s, i + 1, j, last), longestLPB(s, i, j - 1, last));
}

int solve(string s) { return longestLPB(s, 0, (int)s.size() - 1, '\0'); }
