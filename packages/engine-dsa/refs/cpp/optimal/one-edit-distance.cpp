bool solve(string& s, string& t) {
    const string& a = s.size() <= t.size() ? s : t;
    const string& b = s.size() <= t.size() ? t : s;
    if (b.size() - a.size() > 1) return false;
    for (size_t i = 0; i < a.size(); i++) {
        if (a[i] != b[i]) {
            size_t skip = a.size() == b.size() ? 1 : 0;
            for (size_t k = i + skip; k < a.size(); k++)
                if (a[k] != b[k + 1 - skip]) return false;
            return true;
        }
    }
    return b.size() - a.size() == 1;
}
