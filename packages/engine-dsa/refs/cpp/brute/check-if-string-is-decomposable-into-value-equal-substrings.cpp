bool solve(string& s) {
    for (size_t p = 0; p + 1 < s.size(); p += 3) {
        if (s[p] != s[p + 1]) continue;
        string rest = s.substr(0, p) + s.substr(p + 2);
        if (rest.size() % 3 != 0) continue;
        bool ok = true;
        for (size_t q = 0; q < rest.size(); q += 3) {
            if (rest[q] != rest[q + 1] || rest[q] != rest[q + 2]) { ok = false; break; }
        }
        if (ok) return true;
    }
    return false;
}
