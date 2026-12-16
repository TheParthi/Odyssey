int solve(string& s, string& t) {
    size_t i = 0, j = 0;
    bool removed = false;
    while (i < s.size() && j < t.size()) {
        if (s[i] == t[j]) { i++; j++; }
        else if (!removed) { removed = true; i++; }
        else break;
    }
    return (int)j;
}
