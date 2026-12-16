string solve(string& s) {
    string out;
    for (size_t i = 0; i < s.size(); i++) {
        bool dup = false;
        for (size_t j = 0; j < i; j++) if (s[j] == s[i]) { dup = true; break; }
        if (!dup) out += s[i];
    }
    return out;
}
