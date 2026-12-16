string solve(string& s) {
    for (size_t i = 0; i + 1 < s.size(); i++)
        if (s[i] > s[i + 1]) return s.substr(0, i) + s.substr(i + 1);
    return s.substr(0, s.size() - 1);
}
