string solve(string& s) {
    for (int len = (int)s.size() - 1; len > 0; len--)
        if (s.compare(0, len, s, s.size() - len, len) == 0) return s.substr(0, len);
    return "";
}
