static int delVPB(const string& s, int i, int j) {
    if (i >= j) return 0;
    if (s[i] == s[j]) return delVPB(s, i + 1, j - 1);
    return 1 + min(delVPB(s, i + 1, j), delVPB(s, i, j - 1));
}

bool solve(string s, int k) { return delVPB(s, 0, (int)s.size() - 1) <= k; }
