static bool wpMatch(const string& pattern, const string& s, int i, int j, map<char, string>& mp, set<string>& used) {
    if (i == (int)pattern.size()) return j == (int)s.size();
    char c = pattern[i];
    auto it = mp.find(c);
    if (it != mp.end()) {
        const string& w = it->second;
        if (s.compare(j, w.size(), w) != 0) return false;
        return wpMatch(pattern, s, i + 1, j + w.size(), mp, used);
    }
    for (int end = j + 1; end <= (int)s.size() - ((int)pattern.size() - i - 1); end++) {
        string w = s.substr(j, end - j);
        if (used.count(w)) continue;
        mp[c] = w;
        used.insert(w);
        if (wpMatch(pattern, s, i + 1, end, mp, used)) return true;
        mp.erase(c);
        used.erase(w);
    }
    return false;
}

bool solve(string& pattern, string& s) {
    map<char, string> mp;
    set<string> used;
    return wpMatch(pattern, s, 0, 0, mp, used);
}
