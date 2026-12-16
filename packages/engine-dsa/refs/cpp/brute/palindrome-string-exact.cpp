bool solve(string& s) {
    string rev;
    for (int k = (int)s.size() - 1; k >= 0; k--) rev += s[k];
    return rev == s;
}
